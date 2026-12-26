import type { MetadataRoute } from "next";
import { getPublishedPosts } from "@/lib/content";
import { SERVICE_PAGES, WORKING, serviceUrl } from "@/lib/services";
import { SITE } from "@/lib/site";

// No lastModified on the home page on purpose: new Date() during prerender conflicts with Cache Components.
// Posts use their saved timestamps.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPublishedPosts();
  return [
    { url: SITE.url, changeFrequency: "monthly", priority: 1 },
    ...[...SERVICE_PAGES.map(serviceUrl), WORKING.path].map((path) => ({ url: SITE.url + path, changeFrequency: "monthly" as const, priority: 0.9 })),
    ...(posts.length ? [{ url: `${SITE.url}/blog`, lastModified: new Date(posts[0].updatedAt), changeFrequency: "weekly" as const, priority: 0.7 }] : []),
    { url: `${SITE.url}/privacy`, changeFrequency: "yearly" as const, priority: 0.2 },
    { url: `${SITE.url}/terms`, changeFrequency: "yearly" as const, priority: 0.2 },
    ...posts.map((p) => ({
      url: `${SITE.url}/blog/${p.slug}`,
      lastModified: new Date(p.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
