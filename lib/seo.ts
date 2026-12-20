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
