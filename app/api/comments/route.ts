import { submitPublicComment } from "@/lib/server/comments";
import { rateLimit } from "@/lib/server/rateLimit";

const MAX_BODY_BYTES = 8_000;
const LIMIT = 5;
const WINDOW_MS = 10 * 60 * 1000;

const json = (body: unknown, status = 200, headers?: Record<string, string>) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/** Browsers send Origin on same-site POSTs; reject anything from another site. */
function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return !!host && new URL(origin).host === host;
  } catch {
    return false;
  }
}

const clientKey = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";

/** A reader posts a comment or a reply. The address is used only for the rate limit and is not stored. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, error: "forbidden" }, 403);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return json({ ok: false, error: "too-large" }, 413);

  const limited = rateLimit(`comment:${clientKey(req)}`, LIMIT, WINDOW_MS);
  if (!limited.ok) return json({ ok: false, error: "rate-limited" }, 429, { "Retry-After": String(limited.retryAfterSec) });

  let raw: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return json({ ok: false, error: "too-large" }, 413);
    raw = JSON.parse(text);
  } catch {
    return json({ ok: false, error: "bad-request" }, 400);
  }

  try {
    const r = await submitPublicComment(raw);
    if (r.ok) return json({ ok: true, status: r.status });
    if (r.code === "validation") return json({ ok: false, error: "validation", fields: r.fields }, 400);
    const status = r.code === "not-found" ? 404 : r.code === "busy" ? 503 : 409;
    return json({ ok: false, error: r.code, message: r.error }, status);
  } catch (err) {
    console.error("[comments] save failed:", err instanceof Error ? err.message : "unknown error");
    return json({ ok: false, error: "server" }, 500);
  }
}
