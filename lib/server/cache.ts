import "server-only";
import { revalidateTag } from "next/cache";

/** Cache tags used by the public pages (see lib/content.ts). */
export type CacheTag = "settings" | "posts" | "comments";

/**
 * Make the public site pick up a change straight away. `expire: 0` means no
 * stale copy is served, and it works from both Server Actions and Route
 * Handlers (the MCP endpoint), where updateTag() is not allowed.
 */
export function bust(...tags: CacheTag[]) {
  for (const t of tags) revalidateTag(t, { expire: 0 });
}
