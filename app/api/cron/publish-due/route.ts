import { publishDuePosts } from "@/lib/server/posts";
import { rateLimit } from "@/lib/server/rateLimit";
import { checkToken } from "@/lib/server/tokens";

/**
 * Publishes scheduled posts whose time has come. Call it from a cron job (Hostinger: hPanel, Advanced, Cron Jobs), e.g. hourly:
 *   curl -fsS -X POST -H "Authorization: Bearer idv_..." https://insanedev.in/api/cron/publish-due
 * Use a token made on /admin/tokens (name it "cron"); it can be revoked there at any time.
 */

const json = (status: number, body: unknown) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  const bearer = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
  if (!bearer || !(await checkToken(bearer))) {
    if (!rateLimit(`cron-fail:${ip}`, 20, 10 * 60 * 1000).ok) return json(429, { error: "Too many failed attempts." });
    return json(401, { error: "Missing or invalid token." });
  }
  const published = await publishDuePosts();
  return json(200, { published: published.length, posts: published });
}

const notAllowed = () => json(405, { error: "Use POST." });
export const GET = notAllowed;
