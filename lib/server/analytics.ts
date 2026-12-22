import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { dbConfigured, query, sqlTime } from "./db";
import { countryName } from "./geo";
import { sourceGroup } from "./sources";
import { dayRange, UNKNOWN, type AnalyticsFilters, type FilterKey } from "@/lib/analytics-filter";

/**
 * Reads the first-party events (lib/server/events.ts) for the admin Analytics page and Claude's get_analytics.
 *
 * "Visitors" is the number of distinct (day, anonymous id) pairs: the id changes every UTC day on purpose, so a person
 * who comes back on another day counts again. Everything is in UTC days.
 *
 * Filters pick events: page, country, device, browser and system are saved with every event. The source is not:
 * only page views carry it, and it is empty once a visitor reloads. So a visitor's whole day is credited to the
 * site or campaign tag they came with, which also makes clicks and scrolling work with the source filter.
 */

export type Row = { label: string; views: number; visitors: number };
export type Analytics = {
  days: number;
  from: string; // first day included (UTC date)
  to: string; // last day included (UTC date)
  filters: AnalyticsFilters;
  totals: { pageviews: number; visitors: number };
  perDay: { day: string; pageviews: number; visitors: number }[];
  pages: Row[]; // every page, most viewed first
  blog: { index: { views: number; visitors: number }; posts: Row[] }; // /blog and each /blog/<slug>
  referrers: { label: string; views: number }[]; // referring sites; "direct / unknown" when none
  campaigns: { label: string; views: number }[]; // utm_source
  sources: { label: string; views: number }[]; // referrers grouped: Search, Social, AI assistants, ...
  devices: { label: string; views: number }[]; // mobile, tablet, desktop
  browsers: { label: string; views: number }[];
  systems: { label: string; views: number }[]; // operating systems
  countries: { code: string; label: string; views: number }[]; // best-effort, from the IP (which is not stored)
  sections: { section: string; visitors: number }[]; // visitors who scrolled each section into view, on sectionsPage
  sectionsPage: { path: string; visitors: number }; // the home page, or the one page in the filter
  clicks: { event: string; where: string; count: number }[];
  form: { started: number; submitted: number; succeeded: number };
};

const N = (v: unknown) => Number(v ?? 0);
const VISITORS = "COUNT(DISTINCT DATE(ts), vid)"; // vid is only stable within one UTC day
const RANGE = "ts >= ? AND ts < ?";
const PAGEVIEW = "event = 'pageview'";

type Sql = { sql: string; args: unknown[] };

/** One row per visitor and day: where that visitor came from ('' when unknown). Two RANGE arguments. */
const CAME_FROM = `SELECT DATE(ts) AS d, vid,
    COALESCE(MAX(JSON_UNQUOTE(JSON_EXTRACT(props, '$.ref'))), '') AS r,
    COALESCE(MAX(JSON_UNQUOTE(JSON_EXTRACT(props, '$.utm_source'))), '') AS u
  FROM events WHERE ${PAGEVIEW} AND ${RANGE} GROUP BY d, vid`;

const escapeLike = (s: string) => s.replace(/[\\%_]/g, "\\$&");

/** "AND ..." for the page filter: one address, or everything under it when it ends in "/*". */
function pageSql(page: string | undefined): Sql {
  if (!page) return { sql: "", args: [] };
  return page.endsWith("/*") ? { sql: " AND path LIKE ?", args: [`${escapeLike(page.slice(0, -1))}_%`] } : { sql: " AND path = ?", args: [page] };
}

/** "AND ..." for every filter except the page. */
async function visitSql(f: AnalyticsFilters, range: [string, string]): Promise<Sql> {
  let sql = "";
  const args: unknown[] = [];
  for (const [column, value] of [["country", f.country], ["device", f.device], ["browser", f.browser], ["os", f.os]] as const) {
    if (!value) continue;
    if (value === UNKNOWN) sql += ` AND ${column} IS NULL`;
    else {
      sql += ` AND ${column} = ?`;
      args.push(value);
    }
  }
  if (f.source) {
    // The groups are decided in code (sources.ts), so find which sites and tags belong to this one.
    const seen = await query<RowDataPacket>(`SELECT DISTINCT r, u FROM (${CAME_FROM}) AS c`, range);
    const pairs = seen.filter((p) => sourceGroup(String(p.r), String(p.u)) === f.source).map((p) => [p.r, p.u]);
    if (pairs.length === 0) sql += " AND 1 = 0";
    else {
      sql += ` AND (DATE(ts), vid) IN (SELECT d, vid FROM (${CAME_FROM}) AS c WHERE (r, u) IN (?))`;
      args.push(...range, pairs);
    }
  }
  return { sql, args };
}

export type AnalyticsQuery = { days?: number; from?: string; to?: string; filters?: AnalyticsFilters };

export const emptyAnalytics = (range = dayRange({}), filters: AnalyticsFilters = {}): Analytics => ({
  ...range,
  filters,
  totals: { pageviews: 0, visitors: 0 },
  perDay: [],
  pages: [],
  blog: { index: { views: 0, visitors: 0 }, posts: [] },
  referrers: [],
  campaigns: [],
  sources: [],
  devices: [],
  browsers: [],
  systems: [],
  countries: [],
  sections: [],
  sectionsPage: { path: "/", visitors: 0 },
  clicks: [],
  form: { started: 0, submitted: 0, succeeded: 0 },
});

export async function getAnalytics(input: AnalyticsQuery = {}): Promise<Analytics> {
  const range = dayRange(input);
  const f = input.filters ?? {};
  if (!dbConfigured()) return emptyAnalytics(range, f);

  // Whole UTC days: from 00:00 on the first one up to 00:00 after the last one.
  const end = new Date(`${range.to}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 1);
  const span: [string, string] = [sqlTime(`${range.from}T00:00:00Z`), sqlTime(end)];

  const page = pageSql(f.page);
  const visit = await visitSql(f, span);
  const where = `${RANGE}${page.sql}${visit.sql}`;
  const args = [...span, ...page.args, ...visit.args];
  const view = `${PAGEVIEW} AND ${where}`;
  // "How far down the page" only makes sense for one page: the filtered one, or else the home page.
  const sectionsPath = f.page && !f.page.endsWith("/*") ? f.page : "/";
  const onSectionsPage = `${RANGE} AND path = ?${visit.sql}`;
  const sectionArgs = [...span, sectionsPath, ...visit.args];

  const by = (column: string, limit: number) =>
    query<RowDataPacket>(`SELECT COALESCE(${column}, '') AS k, COUNT(*) AS pv FROM events WHERE ${view} GROUP BY k ORDER BY pv DESC, k LIMIT ${limit}`, args);

  const [total, perDay, pages, came, devs, brs, oss, ctrs, secs, secsTotal, clicks, form] = await Promise.all([
    query<RowDataPacket>(`SELECT COUNT(*) AS pv, ${VISITORS} AS v FROM events WHERE ${view}`, args),
    query<RowDataPacket>(`SELECT DATE(ts) AS d, COUNT(*) AS pv, COUNT(DISTINCT vid) AS v FROM events WHERE ${view} GROUP BY d ORDER BY d`, args),
    query<RowDataPacket>(`SELECT path, COUNT(*) AS pv, ${VISITORS} AS v FROM events WHERE ${view} GROUP BY path ORDER BY pv DESC, path LIMIT 200`, args),
    query<RowDataPacket>(
      `SELECT c.r, c.u, SUM(e.pv) AS pv
       FROM (SELECT DATE(ts) AS d, vid, COUNT(*) AS pv FROM events WHERE ${view} GROUP BY d, vid) AS e
       JOIN (${CAME_FROM}) AS c ON c.d = e.d AND c.vid = e.vid
       GROUP BY c.r, c.u ORDER BY pv DESC LIMIT 500`,
      [...args, ...span],
    ),
    by("device", 5),
    by("browser", 12),
    by("os", 12),
    by("country", 250),
    query<RowDataPacket>(
      `SELECT JSON_UNQUOTE(JSON_EXTRACT(props, '$.section')) AS s, ${VISITORS} AS v FROM events WHERE event = 'section_view' AND ${onSectionsPage} GROUP BY s ORDER BY v DESC, s`,
      sectionArgs,
    ),
    query<RowDataPacket>(`SELECT ${VISITORS} AS v FROM events WHERE ${PAGEVIEW} AND ${onSectionsPage}`, sectionArgs),
    query<RowDataPacket>(
      `SELECT event, COALESCE(JSON_UNQUOTE(JSON_EXTRACT(props, '$.where')), '') AS w, COUNT(*) AS n FROM events
       WHERE ${where} AND event NOT IN ('pageview', 'section_view', 'theme_toggle') AND event NOT LIKE 'form\\_%' GROUP BY event, w ORDER BY n DESC, event, w LIMIT 25`,
      args,
    ),
    query<RowDataPacket>(`SELECT event, ${VISITORS} AS v FROM events WHERE ${where} AND event IN ('form_start', 'form_submit', 'form_success') GROUP BY event`, args),
  ]);

  const pageRows: Row[] = pages.map((r) => ({ label: String(r.path), views: N(r.pv), visitors: N(r.v) }));
  const blogIndex = pageRows.find((p) => p.label === "/blog" || p.label === "/blog/");
  const formBy = Object.fromEntries(form.map((r) => [r.event, N(r.v)]));
  /** Adds up page views under a name taken from where the visitor came from; an empty name is skipped. */
  const sumBy = (name: (r: RowDataPacket) => string) => {
    const sums = new Map<string, number>();
    for (const r of came) if (name(r)) sums.set(name(r), (sums.get(name(r)) ?? 0) + N(r.pv));
    return [...sums].map(([label, views]) => ({ label, views })).sort((a, b) => b.views - a.views);
  };
  return {
    ...range,
    filters: f,
    totals: { pageviews: N(total[0]?.pv), visitors: N(total[0]?.v) },
    perDay: perDay.map((r) => ({ day: String(r.d), pageviews: N(r.pv), visitors: N(r.v) })),
    pages: pageRows,
    blog: { index: { views: blogIndex?.views ?? 0, visitors: blogIndex?.visitors ?? 0 }, posts: pageRows.filter((p) => /^\/blog\/[^/]+$/.test(p.label)) },
    referrers: sumBy((r) => String(r.r) || "direct / unknown").slice(0, 15),
    campaigns: sumBy((r) => String(r.u)).slice(0, 10),
    sources: sumBy((r) => sourceGroup(String(r.r), String(r.u))),
    devices: devs.map((r) => ({ label: String(r.k), views: N(r.pv) })),
    browsers: brs.map((r) => ({ label: String(r.k || "Unknown"), views: N(r.pv) })),
    systems: oss.map((r) => ({ label: String(r.k || "Unknown"), views: N(r.pv) })),
    countries: ctrs.map((r) => ({ code: String(r.k), label: r.k ? countryName(String(r.k)) : "Unknown", views: N(r.pv) })),
    sections: secs.map((r) => ({ section: String(r.s), visitors: N(r.v) })),
    sectionsPage: { path: sectionsPath, visitors: N(secsTotal[0]?.v) },
    clicks: clicks.map((r) => ({ event: String(r.event), where: String(r.w), count: N(r.n) })),
    form: { started: formBy.form_start ?? 0, submitted: formBy.form_submit ?? 0, succeeded: formBy.form_success ?? 0 },
  };
}

export type FilterOption = { value: string; label: string };

/** Everything that can be picked for these days, whatever filters are on now, so one choice can be swapped for another. */
export async function filterOptions(a: Analytics): Promise<Record<FilterKey, FilterOption[]>> {
  const all = Object.keys(a.filters).length ? await getAnalytics({ from: a.from, to: a.to }) : a;
  const named = (rows: { label: string }[]) => rows.map((r) => ({ value: r.label === "Unknown" ? UNKNOWN : r.label, label: r.label }));
  return {
    page: all.pages.map((p) => ({ value: p.label, label: p.label })),
    source: named(all.sources),
    country: all.countries.map((c) => ({ value: c.code || UNKNOWN, label: c.label })),
    device: named(all.devices),
    browser: named(all.browsers),
    os: named(all.systems),
  };
}

/** Per-day series with the empty days filled in, oldest first (for the chart). */
export function filledDays(a: Analytics): { day: string; pageviews: number; visitors: number }[] {
  if (!a.from) return [];
  const byDay = new Map(a.perDay.map((d) => [d.day, d]));
  const out: { day: string; pageviews: number; visitors: number }[] = [];
  const d = new Date(`${a.from}T00:00:00Z`);
  for (let i = 0; i < a.days; i++, d.setUTCDate(d.getUTCDate() + 1)) {
    const key = d.toISOString().slice(0, 10);
    out.push(byDay.get(key) ?? { day: key, pageviews: 0, visitors: 0 });
  }
  return out;
}
