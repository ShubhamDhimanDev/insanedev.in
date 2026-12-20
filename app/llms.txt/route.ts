import { getPublishedPosts, getSettings } from "@/lib/content";
import { buildLlmsTxt } from "@/lib/llms";

// Built from site data and the AEO settings (admin panel); anything still containing a placeholder marker is left out.
export async function GET() {
  const [settings, posts] = await Promise.all([getSettings(), getPublishedPosts()]);
  return new Response(buildLlmsTxt(settings, posts), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
