import { CORS, clientIp, exchangeCode, issuerOf, refreshTokens, type TokenResult } from "@/lib/server/oauth";
import { rateLimit } from "@/lib/server/rateLimit";

/** Token endpoint: authorization_code (with PKCE) and refresh_token (rotating). Public clients, so no client secret. */

const headers = { ...CORS, "Cache-Control": "no-store", Pragma: "no-cache" };
const json = (status: number, body: unknown) => Response.json(body, { status, headers });

async function readFields(req: Request): Promise<(k: string) => string> {
  const type = req.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    const o = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    return (k) => (typeof o[k] === "string" ? (o[k] as string) : "");
  }
  const fd = await req.formData().catch(() => null);
  return (k) => {
    const v = fd?.get(k);
    return typeof v === "string" ? v : "";
  };
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  const get = await readFields(req);
  const issuer = issuerOf(req);

  let result: TokenResult;
  switch (get("grant_type")) {
    case "authorization_code":
      result = await exchangeCode({ code: get("code"), clientId: get("client_id"), redirectUri: get("redirect_uri"), verifier: get("code_verifier"), resource: get("resource") }, issuer);
      break;
    case "refresh_token":
      result = await refreshTokens({ refreshToken: get("refresh_token"), clientId: get("client_id") });
      break;
    default:
      return json(400, { error: "unsupported_grant_type", error_description: "Use authorization_code or refresh_token." });
  }
  if (result.ok) return json(200, result.body);

  // Slow down anyone guessing codes or refresh tokens.
  if (!rateLimit(`oauth-token-fail:${ip}`, 30, 10 * 60 * 1000).ok) return json(429, { error: "temporarily_unavailable", error_description: "Too many failed attempts." });
  return json(result.status, result.error);
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
