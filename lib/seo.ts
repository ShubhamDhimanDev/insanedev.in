import type { SiteSettings } from "@/lib/settings-types";

/**
 * One switch for launch: set SITE_LIVE=true at BUILD time to allow indexing
 * and to make `npm run build` fail if any [YOUR INPUT]/[VERIFY] marker is left
 * (scripts/check-content.mjs). Default: not indexable.
 */
export const IS_LIVE = process.env.SITE_LIVE === "true";

const MARKER = /\[(?:YOUR INPUT|VERIFY)[^\]]*\]/;

/** Admin setting wins; "auto" follows the build-time SITE_LIVE switch. */
export const isIndexable = (indexing: "auto" | "on" | "off") => (indexing === "auto" ? IS_LIVE : indexing === "on");

/** True if a copy string still contains an unfinished marker. */
export const hasMarker = (s: string) => MARKER.test(s);

type SeoSettings = SiteSettings["seo"];

/**
 * The picture shown when a page is shared: the page's own image, then the default from the admin
 * SEO page, then the generated card (app/opengraph-image.tsx). Always explicit, because a page
 * that sets `openGraph` drops the layout's images, and on the home page the generated card would
 * otherwise win over the admin setting.
 */
export function shareImages(seo: SeoSettings, own?: { url: string; alt?: string }) {
  if (own) return [own];
  if (seo.ogImage) return [{ url: seo.ogImage }];
  return [{ url: "/opengraph-image", width: 1200, height: 630 }];
}

/** Share tags for the home page, and for every page that does not set its own. */
export function siteOpenGraph(seo: SeoSettings) {
  return {
    type: "website" as const,
    url: "/",
    siteName: seo.siteName,
    title: seo.homeTitle,
    description: seo.homeDescription,
    locale: "en",
    images: shareImages(seo),
  };
}
