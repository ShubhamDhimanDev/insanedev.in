import { CORS, issuerOf, protectedResourceMetadata } from "@/lib/server/oauth";

/** RFC 9728: tells an MCP client which authorization server protects /api/mcp. Also answers the path-suffixed form. */
export async function GET(req: Request) {
  return Response.json(protectedResourceMetadata(issuerOf(req)), { headers: { ...CORS, "Cache-Control": "public, max-age=300" } });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
