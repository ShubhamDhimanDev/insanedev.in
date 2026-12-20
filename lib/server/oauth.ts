import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { safeEqual, sha256 } from "./crypto";
import { exec, fromJson, iso, query, sqlTime } from "./db";

/**
 * OAuth 2.1 authorization server for the MCP endpoint, so claude.ai (and any MCP client that
 * discovers OAuth) can connect without a pasted token. One owner, so the "login" is the admin password.
 *
 *   discovery   /.well-known/oauth-protected-resource[/api/mcp]   (RFC 9728)
 *               /.well-known/oauth-authorization-server           (RFC 8414)
 *   register    POST /oauth/register       dynamic client registration (RFC 7591), public clients only
 *   authorize   GET/POST /oauth/authorize  authorization code + PKCE (S256 only), owner enters the admin password
 *   token       POST /oauth/token          code exchange and refresh-token rotation
 *
 * Tokens are random, shown once, and stored only as SHA-256. Static tokens from /admin/tokens keep working.
 */

export const ACCESS_PREFIX = "ida_";
export const REFRESH_PREFIX = "idr_";
export const ACCESS_TTL_S = 60 * 60;
export const REFRESH_TTL_S = 30 * 24 * 60 * 60;
export const CODE_TTL_S = 5 * 60;
export const SCOPE = "mcp";

const secret = (prefix: string) => `${prefix}${randomBytes(32).toString("base64url")}`;
const plus = (seconds: number) => sqlTime(new Date(Date.now() + seconds * 1000));

// --- addresses -----------------------------------------------------------------

/**
 * The public address of this site. Set OAUTH_ISSUER (e.g. https://insanedev.in) in production; without
 * it the address is taken from the request, which is fine for local development.
 */
export function issuerOf(req: Request): string {
  const fixed = process.env.OAUTH_ISSUER?.trim().replace(/\/+$/, "");
  if (fixed) return fixed;
  const url = new URL(req.url);
  const host = req.headers.get("x-forwarded-host")?.split(",")[0].trim() || req.headers.get("host") || url.host;
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0].trim() || url.protocol.replace(":", "");
  return /^[a-z0-9.\-:[\]]+$/i.test(host) && /^https?$/.test(proto) ? `${proto}://${host}` : url.origin;
}

export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";

export const resourceOf = (issuer: string) => `${issuer}/api/mcp`;

export const protectedResourceMetadata = (issuer: string) => ({
  resource: resourceOf(issuer),
  authorization_servers: [issuer],
  bearer_methods_supported: ["header"],
  scopes_supported: [SCOPE],
  resource_name: "insanedev.in admin tools",
});

export const authServerMetadata = (issuer: string) => ({
  issuer,
  authorization_endpoint: `${issuer}/oauth/authorize`,
  token_endpoint: `${issuer}/oauth/token`,
  registration_endpoint: `${issuer}/oauth/register`,
  response_types_supported: ["code"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  code_challenge_methods_supported: ["S256"],
  token_endpoint_auth_methods_supported: ["none"],
  scopes_supported: [SCOPE],
  authorization_response_iss_parameter_supported: true,
});

/** Public endpoints that browsers-based clients may call cross-origin. None of them use cookies. */
export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, MCP-Protocol-Version",
  "Access-Control-Max-Age": "86400",
} as const;

// --- validation helpers -----------------------------------------------------------

/** https, plain http only for the local machine, or an app's own scheme (cursor://, vscode://…). */
export function validRedirectUri(u: string): boolean {
  if (typeof u !== "string" || u.length > 500) return false;
  let url: URL;
  try {
    url = new URL(u);
  } catch {
    return false;
  }
  if (url.hash || url.username || url.password) return false;
  if (url.protocol === "https:") return true;
  if (url.protocol === "http:") return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  return !/^(javascript|data|file|vbscript|about|blob|ftp|ws|wss):$/i.test(url.protocol);
}

const PKCE = /^[A-Za-z0-9\-._~]{43,128}$/;
export const validChallenge = (c: unknown): c is string => typeof c === "string" && PKCE.test(c);
export const validVerifier = (v: unknown): v is string => typeof v === "string" && PKCE.test(v);
export const pkceChallenge = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");

/** A "resource" parameter (RFC 8707) must name this server. */
export function resourceOk(resource: string | null | undefined, issuer: string): boolean {
  if (!resource) return true;
  try {
    return new URL(resource).origin === new URL(issuer).origin;
  } catch {
    return false;
  }
}

// --- clients --------------------------------------------------------------------

export type OAuthClient = { id: string; name: string; redirectUris: string[] };

const registrationSchema = z.object({
  client_name: z.string().trim().max(100).optional(),
  redirect_uris: z.array(z.string()).min(1).max(10),
  token_endpoint_auth_method: z.string().optional(),
  grant_types: z.array(z.string()).optional(),
  response_types: z.array(z.string()).optional(),
});

export type OAuthError = { error: string; error_description: string };
const err = (error: string, error_description: string): OAuthError => ({ error, error_description });

const MAX_CLIENTS = 500;

export async function registerClient(raw: unknown): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; error: OAuthError }> {
  const p = registrationSchema.safeParse(raw);
  if (!p.success) return { ok: false, error: err("invalid_client_metadata", "Send JSON with a redirect_uris array (1 to 10 entries).") };
  const m = p.data;
  if (m.redirect_uris.some((u) => !validRedirectUri(u))) return { ok: false, error: err("invalid_redirect_uri", "Redirect URIs must be https, http://localhost, or an app scheme, without a fragment.") };
  if (m.token_endpoint_auth_method && m.token_endpoint_auth_method !== "none") return { ok: false, error: err("invalid_client_metadata", 'Only public clients are supported (token_endpoint_auth_method "none").') };
  if (m.grant_types && !m.grant_types.includes("authorization_code")) return { ok: false, error: err("invalid_client_metadata", "grant_types must include authorization_code.") };
  if (m.response_types && !m.response_types.includes("code")) return { ok: false, error: err("invalid_client_metadata", "response_types must include code.") };

  // Keep the table bounded: forget old clients that hold no live grant.
  const count = Number((await query<RowDataPacket>("SELECT COUNT(*) AS n FROM oauth_clients"))[0]?.n ?? 0);
  if (count >= MAX_CLIENTS) {
    await exec(
      "DELETE FROM oauth_clients WHERE created_at < ? AND id NOT IN (SELECT client_id FROM oauth_tokens WHERE revoked_at IS NULL AND expires_at > ?)",
      [sqlTime(new Date(Date.now() - 7 * 86_400_000)), sqlTime()],
    );
    const again = Number((await query<RowDataPacket>("SELECT COUNT(*) AS n FROM oauth_clients"))[0]?.n ?? 0);
    if (again >= MAX_CLIENTS) return { ok: false, error: err("temporarily_unavailable", "Too many registered clients. Try again later.") };
  }

  const id = randomUUID();
  const name = (m.client_name || "MCP client").replace(/[\r\n\0]+/g, " ").trim().slice(0, 100) || "MCP client";
  await exec("INSERT INTO oauth_clients (id, name, redirect_uris, created_at) VALUES (?,?,?,?)", [id, name, JSON.stringify(m.redirect_uris), sqlTime()]);
  return {
    ok: true,
    body: {
      client_id: id,
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: name,
      redirect_uris: m.redirect_uris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
  };
}

export async function getClient(id: string): Promise<OAuthClient | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = (await query<RowDataPacket>("SELECT id, name, redirect_uris FROM oauth_clients WHERE id = ?", [id]))[0];
  return r ? { id: r.id, name: r.name, redirectUris: fromJson<string[]>(r.redirect_uris, []) } : null;
}

// --- authorization ----------------------------------------------------------------

export type AuthParams = { clientId: string; redirectUri: string; state: string; challenge: string; resource: string };

export type AuthCheck =
  | { kind: "fatal"; message: string } // do not redirect: the client or redirect URI cannot be trusted
  | { kind: "redirect-error"; redirectUri: string; state: string; error: OAuthError }
  | { kind: "ok"; client: OAuthClient; params: AuthParams };

/** Checks an authorization request (query string or form). Order matters: never redirect to an unverified address. */
export async function checkAuthRequest(get: (k: string) => string | null, issuer: string): Promise<AuthCheck> {
  const clientId = get("client_id") ?? "";
  const redirectUri = get("redirect_uri") ?? "";
  const client = await getClient(clientId);
  if (!client) return { kind: "fatal", message: "Unknown client. Remove the connection in your app and add it again." };
  if (!client.redirectUris.includes(redirectUri)) return { kind: "fatal", message: "The redirect address does not match the one this app registered." };

  const state = (get("state") ?? "").slice(0, 500);
  const fail = (error: string, description: string): AuthCheck => ({ kind: "redirect-error", redirectUri, state, error: err(error, description) });
  if (get("response_type") !== "code") return fail("unsupported_response_type", "response_type must be code.");
  const challenge = get("code_challenge");
  if (!validChallenge(challenge) || get("code_challenge_method") !== "S256") return fail("invalid_request", "PKCE with code_challenge_method=S256 is required.");
  const resource = get("resource") ?? "";
  if (!resourceOk(resource, issuer)) return fail("invalid_target", "resource must be this server.");
  return { kind: "ok", client, params: { clientId, redirectUri, state, challenge, resource } };
}

/** Where to send the browser after the owner decides. */
export function redirectWith(redirectUri: string, issuer: string, params: Record<string, string>): string {
  const u = new URL(redirectUri);
  for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v);
  u.searchParams.set("iss", issuer);
  return u.toString();
}

export async function createCode(p: AuthParams): Promise<string> {
  const code = secret("idc_");
  await exec("INSERT INTO oauth_codes (hash, client_id, family_id, redirect_uri, challenge, created_at, expires_at) VALUES (?,?,?,?,?,?,?)", [
    sha256(code),
    p.clientId,
    randomUUID(),
    p.redirectUri,
    p.challenge,
    sqlTime(),
    plus(CODE_TTL_S),
  ]);
  return code;
}

// --- tokens -----------------------------------------------------------------------

export type TokenResponse = { access_token: string; token_type: "Bearer"; expires_in: number; refresh_token: string; scope: string };
export type TokenResult = { ok: true; body: TokenResponse } | { ok: false; status: number; error: OAuthError };

let lastCleanup = 0;
async function cleanup() {
  if (Date.now() - lastCleanup < 3_600_000) return;
  lastCleanup = Date.now();
  const cutoff = sqlTime(new Date(Date.now() - 86_400_000));
  await exec("DELETE FROM oauth_codes WHERE expires_at < ?", [cutoff]).catch(() => {});
  await exec("DELETE FROM oauth_tokens WHERE expires_at < ?", [cutoff]).catch(() => {});
}

async function issueTokens(clientId: string, familyId: string): Promise<TokenResponse> {
  const access = secret(ACCESS_PREFIX);
  const refresh = secret(REFRESH_PREFIX);
  const now = sqlTime();
  await exec("INSERT INTO oauth_tokens (id, hash, kind, client_id, family_id, created_at, expires_at) VALUES (?,?,?,?,?,?,?), (?,?,?,?,?,?,?)", [
    randomUUID(), sha256(access), "access", clientId, familyId, now, plus(ACCESS_TTL_S),
    randomUUID(), sha256(refresh), "refresh", clientId, familyId, now, plus(REFRESH_TTL_S),
  ]);
  void cleanup();
  return { access_token: access, token_type: "Bearer", expires_in: ACCESS_TTL_S, refresh_token: refresh, scope: SCOPE };
}

const revokeFamily = (familyId: string) => exec("UPDATE oauth_tokens SET revoked_at = ? WHERE family_id = ? AND revoked_at IS NULL", [sqlTime(), familyId]);
const bad = (error: string, description: string, status = 400): TokenResult => ({ ok: false, status, error: err(error, description) });

export async function exchangeCode(a: { code: string; clientId: string; redirectUri: string; verifier: string; resource?: string }, issuer: string): Promise<TokenResult> {
  if (!a.code || !a.clientId || !a.redirectUri) return bad("invalid_request", "code, client_id and redirect_uri are required.");
  if (!validVerifier(a.verifier)) return bad("invalid_request", "code_verifier is missing or malformed.");
  if (!resourceOk(a.resource, issuer)) return bad("invalid_target", "resource must be this server.");

  const row = (await query<RowDataPacket>("SELECT * FROM oauth_codes WHERE hash = ?", [sha256(a.code)]))[0];
  if (!row) return bad("invalid_grant", "Unknown or expired code.");
  if (row.used_at) {
    // A code is single use. Seeing it again means it leaked: cancel whatever it produced.
    await revokeFamily(row.family_id);
    return bad("invalid_grant", "That code was already used.");
  }
  if (new Date(iso(row.expires_at)!).getTime() < Date.now()) return bad("invalid_grant", "The code expired. Start the connection again.");
  if (row.client_id !== a.clientId || row.redirect_uri !== a.redirectUri) return bad("invalid_grant", "client_id or redirect_uri does not match the request that made this code.");
  if (!safeEqual(pkceChallenge(a.verifier), row.challenge)) return bad("invalid_grant", "PKCE verification failed.");

  const claim = await exec("UPDATE oauth_codes SET used_at = ? WHERE hash = ? AND used_at IS NULL", [sqlTime(), sha256(a.code)]);
  if (!claim.affectedRows) return bad("invalid_grant", "That code was already used.");
  return { ok: true, body: await issueTokens(row.client_id, row.family_id) };
}

export async function refreshTokens(a: { refreshToken: string; clientId: string }): Promise<TokenResult> {
  if (!a.refreshToken.startsWith(REFRESH_PREFIX) || a.refreshToken.length > 200) return bad("invalid_grant", "Unknown refresh token.");
  const row = (await query<RowDataPacket>("SELECT * FROM oauth_tokens WHERE hash = ? AND kind = 'refresh'", [sha256(a.refreshToken)]))[0];
  if (!row || row.client_id !== a.clientId) return bad("invalid_grant", "Unknown refresh token.");
  if (row.revoked_at) return bad("invalid_grant", "This connection was revoked. Connect again.");
  if (row.used_at) {
    // Rotated already: someone is replaying an old token. Close the whole family.
    await revokeFamily(row.family_id);
    return bad("invalid_grant", "That refresh token was already used. The connection was closed for safety; connect again.");
  }
  if (new Date(iso(row.expires_at)!).getTime() < Date.now()) return bad("invalid_grant", "The refresh token expired. Connect again.");

  const claim = await exec("UPDATE oauth_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL AND revoked_at IS NULL", [sqlTime(), row.id]);
  if (!claim.affectedRows) return bad("invalid_grant", "That refresh token was already used.");
  return { ok: true, body: await issueTokens(row.client_id, row.family_id) };
}

/** True if the bearer is a live OAuth access token. Records use at most once a minute. */
export async function checkAccessToken(token: string): Promise<boolean> {
  if (!token.startsWith(ACCESS_PREFIX) || token.length > 200) return false;
  const now = new Date();
  const r = (await query<RowDataPacket>("SELECT id, last_used_at FROM oauth_tokens WHERE hash = ? AND kind = 'access' AND revoked_at IS NULL AND expires_at > ?", [sha256(token), sqlTime(now)]))[0];
  if (!r) return false;
  if (!r.last_used_at || Date.now() - new Date(iso(r.last_used_at)!).getTime() > 60_000) {
    await exec("UPDATE oauth_tokens SET last_used_at = ? WHERE id = ?", [sqlTime(now), r.id]).catch(() => {});
  }
  return true;
}

// --- admin view -------------------------------------------------------------------

export type Grant = { familyId: string; clientName: string; connectedAt: string; lastUsedAt?: string; expiresAt: string };

/** Apps the owner has approved: one per live refresh token (each approval has exactly one unused refresh token). */
export async function listGrants(): Promise<Grant[]> {
  const rows = await query<RowDataPacket>(
    `SELECT t.family_id, COALESCE(c.name, 'Unknown app') AS name, t.expires_at,
            (SELECT MIN(created_at) FROM oauth_tokens x WHERE x.family_id = t.family_id) AS first_at,
            (SELECT MAX(last_used_at) FROM oauth_tokens x WHERE x.family_id = t.family_id) AS last_at
       FROM oauth_tokens t LEFT JOIN oauth_clients c ON c.id = t.client_id
      WHERE t.kind = 'refresh' AND t.used_at IS NULL AND t.revoked_at IS NULL AND t.expires_at > ?
      ORDER BY first_at DESC`,
    [sqlTime()],
  );
  return rows.map((r) => ({ familyId: r.family_id, clientName: r.name, connectedAt: iso(r.first_at)!, lastUsedAt: iso(r.last_at) ?? undefined, expiresAt: iso(r.expires_at)! }));
}

export async function revokeGrant(familyId: string): Promise<void> {
  await revokeFamily(familyId);
}
