import { getPublishedPost, getPublishedPosts, getSettings } from "@/lib/content";
import { buildLlmsFull } from "@/lib/llms";
import type { Post } from "@/lib/posts-types";

// llms.txt plus the full text of every published post.
export async function GET() {
  const [settings, summaries] = await Promise.all([getSettings(), getPublishedPosts()]);
  const posts = (await Promise.all(summaries.map((p) => getPublishedPost(p.slug)))).filter((p): p is Post => p !== null);
  return new Response(buildLlmsFull(settings, summaries, posts), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
