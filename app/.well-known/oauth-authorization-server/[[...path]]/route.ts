import { authServerMetadata, CORS, issuerOf } from "@/lib/server/oauth";

/** RFC 8414: where to register, authorize and get tokens. */
export async function GET(req: Request) {
  return Response.json(authServerMetadata(issuerOf(req)), { headers: { ...CORS, "Cache-Control": "public, max-age=300" } });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
