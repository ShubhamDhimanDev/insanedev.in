import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createMcpServer } from "@/lib/server/mcp";
import { checkAccessToken, issuerOf } from "@/lib/server/oauth";
import { rateLimit } from "@/lib/server/rateLimit";
import { checkToken } from "@/lib/server/tokens";

/**
 * MCP endpoint (Streamable HTTP, stateless) for Claude. Auth, either of:
 *  - a token made on the admin "Claude (MCP)" page, sent as "Authorization: Bearer idv_…", or
 *  - an OAuth access token ("ida_…") obtained through /oauth/* (see lib/server/oauth.ts), which is how
 *    claude.ai connects. A 401 points such clients at the OAuth discovery document.
 * See lib/server/mcp.ts for the tools.
 */

const json = (status: number, body: unknown, headers?: Record<string, string>) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

function clientKey(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

export async function POST(req: Request) {
  const ip = clientKey(req);
  // Slow down anyone guessing tokens: failures are counted per address.
  const bearer = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
  if (!bearer || !((await checkToken(bearer)) || (await checkAccessToken(bearer)))) {
    if (!rateLimit(`mcp-fail:${ip}`, 20, 10 * 60 * 1000).ok) return json(429, { error: "Too many failed attempts." });
    // resource_metadata (RFC 9728) is how an OAuth-capable client finds out where to log in.
    const meta = `resource_metadata="${issuerOf(req)}/.well-known/oauth-protected-resource/api/mcp"`;
    return json(401, { error: bearer ? "Invalid or expired token." : "Missing token." }, { "WWW-Authenticate": `Bearer realm="insanedev"${bearer ? ', error="invalid_token"' : ""}, ${meta}` });
  }
  if (!rateLimit(`mcp:${ip}`, 300, 60 * 1000).ok) return json(429, { error: "Slow down." });

  // Stateless: a fresh server and transport for every request.
  const server = createMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    return await transport.handleRequest(req);
  } finally {
    await transport.close();
    await server.close();
  }
}

// No server-initiated streams or sessions in stateless mode.
const notAllowed = () => json(405, { error: "Use POST." }, { Allow: "POST" });
export const GET = notAllowed;
export const DELETE = notAllowed;
