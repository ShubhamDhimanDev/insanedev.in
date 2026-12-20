import { CORS, clientIp, registerClient } from "@/lib/server/oauth";
import { rateLimit } from "@/lib/server/rateLimit";

/** RFC 7591 dynamic client registration. Public clients only; the owner still has to approve each connection. */

const headers = { ...CORS, "Cache-Control": "no-store" };

export async function POST(req: Request) {
  if (!rateLimit(`oauth-register:${clientIp(req)}`, 20, 60 * 60 * 1000).ok) {
    return Response.json({ error: "temporarily_unavailable", error_description: "Too many registrations. Try again later." }, { status: 429, headers });
  }
  const text = await req.text();
  if (text.length > 10_000) return Response.json({ error: "invalid_client_metadata", error_description: "Request too large." }, { status: 400, headers });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "invalid_client_metadata", error_description: "Send a JSON body." }, { status: 400, headers });
  }
  const r = await registerClient(body);
  return r.ok ? Response.json(r.body, { status: 201, headers }) : Response.json(r.error, { status: 400, headers });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
