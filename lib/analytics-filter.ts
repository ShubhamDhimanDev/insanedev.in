/**
 * What the Analytics page and Claude's get_analytics can filter by. The page keeps every choice in its
 * address, so a filtered view can be bookmarked. No server imports: the filter bar uses this too.
 */

export const FILTER_KEYS = ["page", "source", "country", "device", "browser", "os"] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];
export type AnalyticsFilters = Partial<Record<FilterKey, string>>;

export const FILTER_LABELS: Record<FilterKey, string> = {
  page: "Page",
  source: "Source",
  country: "Country",
  device: "Device",
  browser: "Browser",
  os: "System",
};

/** Filter value for visits where the country, browser or system was not recorded. */
export const UNKNOWN = "unknown";

/** Page filters that stand for every page under an address. */
export const PAGE_GROUPS = [
  { value: "/blog/*", label: "All blog posts" },
  { value: "/case-studies/*", label: "All case studies" },
] as const;

export const MAX_DAYS = 366;
export const DEFAULT_DAYS = 30;

/** First and last day included, as UTC dates. */
export type DayRange = { from: string; to: string; days: number };

const DAY_MS = 86_400_000;
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** The UTC day in ms, or null when the text is not a real date. */
function parseDay(s: string | undefined): number | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const ms = Date.parse(`${s}T00:00:00Z`);
  return Number.isNaN(ms) || isoDay(ms) !== s ? null : ms;
}

/**
 * The days to show. A valid `from` wins over `days`; `to` defaults to today. Dates in the wrong order are
 * swapped, days after today are cut off, and a range longer than MAX_DAYS keeps its newest days.
 */
export function dayRange(input: { days?: number; from?: string; to?: string }, now = new Date()): DayRange {
  const today = Date.parse(`${isoDay(now.getTime())}T00:00:00Z`);
  let from = parseDay(input.from);
  let to = parseDay(input.to) ?? today;
  if (from === null) {
    const days = Math.max(1, Math.min(Math.trunc(input.days ?? DEFAULT_DAYS) || DEFAULT_DAYS, MAX_DAYS));
    to = Math.min(to, today);
    from = to - (days - 1) * DAY_MS;
  } else {
    if (from > to) [from, to] = [to, from];
    to = Math.min(to, today);
    from = Math.max(Math.min(from, to), to - (MAX_DAYS - 1) * DAY_MS);
  }
  return { from: isoDay(from), to: isoDay(to), days: Math.round((to - from) / DAY_MS) + 1 };
}

/** Address of the Analytics page for these days and filters. A preset is ?days=, other ranges are ?from=&to=. */
export function analyticsHref(range: { days: number } | { from: string; to: string }, filters: AnalyticsFilters = {}): string {
  const q = new URLSearchParams("from" in range ? { from: range.from, to: range.to } : { days: String(range.days) });
  for (const k of FILTER_KEYS) if (filters[k]) q.set(k, filters[k]);
  return `/admin/analytics?${q}`;
}
