import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/content";
import { isIndexable } from "@/lib/seo";
import { SITE } from "@/lib/site";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { seo, aeo } = await getSettings();
  if (!isIndexable(seo.indexing)) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", ...seo.extraDisallow] },
      // One rule per blocked AI crawler (AEO page in the admin panel).
      ...aeo.blockedCrawlers.map((userAgent) => ({ userAgent, disallow: "/" })),
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
