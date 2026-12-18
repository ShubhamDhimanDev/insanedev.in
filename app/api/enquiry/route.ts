import { enquirySchema, fieldErrors } from "@/lib/schema";
import { sendEnquiryMail } from "@/lib/server/mail";
import { rateLimit } from "@/lib/server/rateLimit";
import { saveEnquiry } from "@/lib/server/store";

const MAX_BODY_BYTES = 20_000;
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

/** Behind a reverse proxy the client IP is the first X-Forwarded-For entry. */
function clientKey(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, error: "forbidden" }, 403);

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return json({ ok: false, error: "too-large" }, 413);

  const limited = rateLimit(`enquiry:${clientKey(req)}`, LIMIT, WINDOW_MS);
  if (!limited.ok) {
    return json({ ok: false, error: "rate-limited" }, 429, { "Retry-After": String(limited.retryAfterSec) });
  }

  let raw: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return json({ ok: false, error: "too-large" }, 413);
    raw = JSON.parse(text);
  } catch {
    return json({ ok: false, error: "bad-request" }, 400);
  }

  const parsed = enquirySchema.safeParse(raw);
  if (!parsed.success) {
    return json({ ok: false, error: "validation", fields: fieldErrors(parsed.error) }, 400);
  }

  // Honeypot filled: pretend success so bots learn nothing; store nothing.
  if (parsed.data.website) return json({ ok: true });

  let saved;
  try {
    saved = await saveEnquiry(parsed.data);
  } catch (err) {
    console.error("[enquiry] save failed:", err instanceof Error ? err.message : "unknown error");
  }

  // Mail needs a stored record shape; if saving failed, still try to email the lead.
  const record =
    saved ??
    ({ ...parsed.data, id: "unsaved", receivedAt: new Date().toISOString() } as Parameters<typeof sendEnquiryMail>[0]);
  const mail = await sendEnquiryMail(record);

  // Success if the lead reached either place.
  if (saved || mail.sent) return json({ ok: true });
  return json({ ok: false, error: "server" }, 500);
}
