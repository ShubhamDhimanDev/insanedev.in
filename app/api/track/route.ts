import { saveEvent, visitorId, type StoredEvent } from "@/lib/server/events";
import { countryOf } from "@/lib/server/geo";
import { browserFromUa, deviceFromUa, osFromUa } from "@/lib/server/ua";
import { rateLimit } from "@/lib/server/rateLimit";

const MAX_BODY_BYTES = 2_000;
const EVENT_RE = /^[a-z0-9_]{1,40}$/;
const noContent = (status = 204) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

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

/** Keep only a few short primitive values; anything else is dropped. */
function cleanProps(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return undefined;
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(input).slice(0, 6)) {
    if (!/^[a-z0-9_]{1,30}$/i.test(k)) continue;
    if (typeof v === "string") out[k] = v.slice(0, 80);
    else if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
    else if (typeof v === "boolean") out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return noContent(403);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return noContent(413);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  if (!rateLimit(`track:${ip}`, 120, 60_000).ok) return noContent(429);

  let raw: { e?: unknown; p?: unknown; props?: unknown };
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return noContent(413);
    raw = JSON.parse(text);
  } catch {
    return noContent(400);
  }
  if (typeof raw.e !== "string" || !EVENT_RE.test(raw.e)) return noContent(400);
  if (typeof raw.p !== "string" || !raw.p.startsWith("/")) return noContent(400);

  const ua = req.headers.get("user-agent") ?? "";
  const device = deviceFromUa(ua);
  if (device === "bot") return noContent(); // do not count crawlers

  try {
    const event: StoredEvent = {
      ts: new Date().toISOString(),
      event: raw.e,
      path: raw.p.slice(0, 120),
      vid: await visitorId(ip, ua),
      device,
      browser: browserFromUa(ua),
      os: osFromUa(ua),
      // Looked up from the IP and then forgotten: only the country code is kept.
      country: await countryOf(req.headers, ip),
      props: cleanProps(raw.props),
    };
    await saveEvent(event);
  } catch (err) {
    console.error("[track] save failed:", err instanceof Error ? err.message : "unknown error");
  }
  return noContent();
}
