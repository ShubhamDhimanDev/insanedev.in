import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// No lastModified on purpose: new Date() during prerender conflicts with Cache Components.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITE.url, changeFrequency: "monthly", priority: 1 }];
}
