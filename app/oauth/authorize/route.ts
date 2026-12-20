import { safeEqual } from "@/lib/server/crypto";
import { checkAuthRequest, clientIp, createCode, issuerOf, redirectWith, type AuthCheck } from "@/lib/server/oauth";
import { rateLimit } from "@/lib/server/rateLimit";

/**
 * The page an MCP client sends you to. You prove you are the owner with the admin password and approve
 * (or deny) the app. It is a Route Handler returning plain HTML so it needs no session cookie (the admin
 * cookie is scoped to /admin) and cannot be prerendered. Everything shown from the request is escaped.
 */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const KNOWN_HOSTS = new Set(["claude.ai", "www.claude.ai", "claude.com", "www.claude.com", "localhost", "127.0.0.1", "[::1]"]);

const FIELDS = ["client_id", "redirect_uri", "response_type", "state", "code_challenge", "code_challenge_method", "resource", "scope"] as const;

const STYLE = `
:root{color-scheme:light dark;--bg:#f4f7fa;--card:#fff;--text:#0b1f3a;--muted:#52606d;--line:#d5dde5;--accent:#0b7285;--warn:#9a5b00;--err:#b42318}
@media (prefers-color-scheme:dark){:root{--bg:#111214;--card:#1a1c1f;--text:#eceef0;--muted:#a3abb3;--line:#2c3036;--accent:#c6f432;--warn:#f0b429;--err:#ff8a80}}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:1.25rem;background:var(--bg);color:var(--text);font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
main{width:100%;max-width:30rem;background:var(--card);border:1px solid var(--line);border-radius:1rem;padding:1.75rem}
h1{font-size:1.35rem;margin:0 0 .75rem}p{margin:.6rem 0}.muted{color:var(--muted);font-size:.92rem}
ul{margin:.6rem 0;padding-left:1.2rem}label{display:block;font-weight:600;margin-top:1.1rem}
input[type=password]{width:100%;margin-top:.35rem;padding:.65rem .75rem;border-radius:.6rem;border:1px solid var(--line);background:transparent;color:inherit;font:inherit}
.row{display:flex;gap:.75rem;margin-top:1.25rem}button{flex:1;padding:.7rem 1rem;border-radius:.6rem;border:1px solid var(--line);background:transparent;color:inherit;font:inherit;font-weight:600;cursor:pointer}
button.go{background:var(--accent);border-color:var(--accent);color:#fff}@media (prefers-color-scheme:dark){button.go{color:#111214}}
.warn{border:1px solid var(--warn);color:var(--warn);border-radius:.6rem;padding:.6rem .8rem;font-size:.92rem}.err{color:var(--err);font-weight:600}
`;

const html = (status: number, body: string) =>
  new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Connect an app · insanedev.in</title><style>${STYLE}</style></head><body><main>${body}</main></body></html>`, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });

const fatal = (message: string) => html(400, `<h1>Can’t connect this app</h1><p>${esc(message)}</p><p class="muted">Nothing was changed. Close this tab and start again from the app.</p>`);

function consent(check: Extract<AuthCheck, { kind: "ok" }>, values: Record<string, string>, error?: string) {
  const { client, params } = check;
  const host = (() => {
    try {
      const u = new URL(params.redirectUri);
      return u.host || u.protocol;
    } catch {
      return "unknown";
    }
  })();
  const known = KNOWN_HOSTS.has(host.replace(/:\d+$/, "").toLowerCase());
  const hidden = FIELDS.map((k) => `<input type="hidden" name="${k}" value="${esc(values[k] ?? "")}">`).join("");
  return html(
    error ? 401 : 200,
    `<h1>Connect <b>${esc(client.name)}</b>?</h1>
<p>This app asks to manage <b>insanedev.in</b> for you:</p>
<ul><li>blog posts, images, SEO and AEO settings</li><li>leads, notes and the booking link</li><li>read your mailbox and write emails (you still approve them, unless you turned that off)</li></ul>
<p class="muted">After you decide, your browser goes back to <b>${esc(host)}</b>. It never sees your admin password, SMTP login or the saved tokens.</p>
${known ? "" : `<p class="warn">This address is not one we recognise. Only continue if you started this connection yourself, from an app you trust.</p>`}
<form method="post">${hidden}
<label for="pw">Admin password</label>
<input id="pw" name="password" type="password" autocomplete="current-password" required autofocus>
${error ? `<p class="err" role="alert">${esc(error)}</p>` : ""}
<div class="row"><button class="go" name="decision" value="approve">Approve</button><button name="decision" value="deny" formnovalidate>Deny</button></div>
</form>`,
  );
}

const go = (url: string) => new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });

export async function GET(req: Request) {
  const issuer = issuerOf(req);
  const sp = new URL(req.url).searchParams;
  const check = await checkAuthRequest((k) => sp.get(k), issuer).catch(() => null);
  if (!check) return fatal("The server could not check this request. Is the database connected?");
  if (check.kind === "fatal") return fatal(check.message);
  if (check.kind === "redirect-error") return go(redirectWith(check.redirectUri, issuer, { error: check.error.error, error_description: check.error.error_description, state: check.state }));
  return consent(check, Object.fromEntries(FIELDS.map((k) => [k, sp.get(k) ?? ""])));
}

export async function POST(req: Request) {
  const issuer = issuerOf(req);
  const fd = await req.formData().catch(() => null);
  if (!fd) return fatal("The request could not be read.");
  const val = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" ? v : null;
  };
  const check = await checkAuthRequest(val, issuer).catch(() => null);
  if (!check) return fatal("The server could not check this request. Is the database connected?");
  if (check.kind === "fatal") return fatal(check.message);
  if (check.kind === "redirect-error") return go(redirectWith(check.redirectUri, issuer, { error: check.error.error, error_description: check.error.error_description, state: check.state }));

  const { params } = check;
  if (val("decision") === "deny") return go(redirectWith(params.redirectUri, issuer, { error: "access_denied", error_description: "The owner declined.", state: params.state }));

  const values = Object.fromEntries(FIELDS.map((k) => [k, val(k) ?? ""]));
  const admin = process.env.ADMIN_PASSWORD;
  if (!admin) return consent(check, values, "Admin is not set up on this server (ADMIN_PASSWORD is missing).");
  const limited = rateLimit(`oauth-authorize:${clientIp(req)}`, 8, 15 * 60 * 1000);
  if (!limited.ok) return consent(check, values, `Too many attempts. Try again in ${Math.ceil(limited.retryAfterSec / 60)} min.`);
  if (!safeEqual(val("password") ?? "", admin)) return consent(check, values, "Wrong password.");

  const code = await createCode(params);
  return go(redirectWith(params.redirectUri, issuer, { code, state: params.state }));
}
