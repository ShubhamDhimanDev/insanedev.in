import { cacheLife, cacheTag } from "next/cache";
import { dbConfigured } from "@/lib/server/db";
import { readSettings } from "@/lib/server/settings";
import { listPublishedPosts, readPost } from "@/lib/server/posts";
import type { SiteSettings } from "@/lib/settings-types";
import type { Post, PostSummary } from "@/lib/posts-types";

/**
 * What the PUBLIC site reads. Cached, and refreshed the moment the admin panel
 * or the MCP endpoint saves something (lib/server/cache.ts busts these tags).
 * Never put SMTP or lead data in here.
 */

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag("settings");
  cacheLife("days");
  return readSettings();
}

export async function getPublishedPosts(): Promise<PostSummary[]> {
  "use cache";
  cacheTag("posts");
  cacheLife("days");
  if (!dbConfigured()) return []; // no database yet (e.g. a first build): an empty blog
  return listPublishedPosts();
}

export async function getPublishedPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheTag("posts");
  cacheLife("days");
  if (!dbConfigured()) return null;
  const p = await readPost({ slug });
  return p && p.status === "published" ? p : null;
}
