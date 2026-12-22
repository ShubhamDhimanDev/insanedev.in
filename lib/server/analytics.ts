import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { dbConfigured, query, sqlTime, transaction } from "./db";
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
 *
 * Without filters, days that are over are read from the daily summary (event_days) instead of being counted again.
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
// Longest keys kept in event_days (k1 and k2).
const K1 = 120;
const K2 = 80;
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

type Measure = { day: string; metric: string; k1: string; k2: string; views: number; visitors: number };

/**
 * Counts everything the page shows, one row per UTC day, metric and key. A visitor id lives for one day, so
 * the visitors of several days can simply be added up; that is what makes the daily summary below possible.
 */
async function measure(span: [string, string], f: AnalyticsFilters, sectionsPath: string): Promise<Measure[]> {
  const page = pageSql(f.page);
  const visit = await visitSql(f, span);
  const where = `${RANGE}${page.sql}${visit.sql}`;
  const args = [...span, ...page.args, ...visit.args];
  const view = `${PAGEVIEW} AND ${where}`;
  const onSectionsPage = `${RANGE} AND path = ?${visit.sql}`;
  const sectionArgs = [...span, sectionsPath, ...visit.args];

  const count = async (metric: string, k1: string, k2: string, cond: string, condArgs: unknown[]): Promise<Measure[]> => {
    const rows = await query<RowDataPacket>(
      `SELECT DATE(ts) AS d, ${k1} AS k1, ${k2} AS k2, COUNT(*) AS pv, COUNT(DISTINCT vid) AS v FROM events WHERE ${cond} GROUP BY d, k1, k2`,
      condArgs,
    );
    return rows.map((r) => ({ day: String(r.d), metric, k1: String(r.k1), k2: String(r.k2), views: N(r.pv), visitors: N(r.v) }));
  };
  const prop = (name: string, max: number) => `COALESCE(LEFT(JSON_UNQUOTE(JSON_EXTRACT(props, '$.${name}')), ${max}), '')`;

  const all = await Promise.all([
    count("total", "''", "''", view, args),
    count("page", "path", "''", view, args),
    ...["device", "browser", "os", "country"].map((c) => count(c, `COALESCE(${c}, '')`, "''", view, args)),
    count("section", prop("section", K1), "''", `event = 'section_view' AND ${onSectionsPage}`, sectionArgs),
    count("sections_page", "''", "''", `${PAGEVIEW} AND ${onSectionsPage}`, sectionArgs),
    count("click", "event", prop("where", K2), `${where} AND event NOT IN ('pageview', 'section_view', 'theme_toggle') AND event NOT LIKE 'form\\_%'`, args),
    count("form", "event", "''", `${where} AND event IN ('form_start', 'form_submit', 'form_success')`, args),
    query<RowDataPacket>(
      `SELECT e.d, LEFT(c.r, ${K1}) AS k1, LEFT(c.u, ${K2}) AS k2, SUM(e.pv) AS pv, COUNT(*) AS v
       FROM (SELECT DATE(ts) AS d, vid, COUNT(*) AS pv FROM events WHERE ${view} GROUP BY d, vid) AS e
       JOIN (${CAME_FROM}) AS c ON c.d = e.d AND c.vid = e.vid
       GROUP BY e.d, k1, k2`,
      [...args, ...span],
    ).then((rows) => rows.map((r): Measure => ({ day: String(r.d), metric: "source", k1: String(r.k1), k2: String(r.k2), views: N(r.pv), visitors: N(r.v) }))),
  ]);
  return all.flat();
}

// --- daily summary ---------------------------------------------------------------

const DAY_MS = 86_400_000;
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const midnight = (day: string) => Date.parse(`${day}T00:00:00Z`);
/** Whole UTC days: from 00:00 on the first one up to 00:00 after the last one. */
const spanOf = (from: string, to: string): [string, string] => [sqlTime(`${from}T00:00:00Z`), sqlTime(new Date(midnight(to) + DAY_MS))];
/** How long after midnight a day counts as over: events that were still on their way are saved by then. */
const SETTLE_MS = 10 * 60_000;
const HOME = "/";

/**
 * Saves finished days in event_days. Every day gets a "total" row, also a day without visits: that row says the
 * day is done. It goes in first and must be new, so when two requests do the same day only one of them saves it.
 */
async function saveDays(days: string[], rows: Measure[]): Promise<void> {
  const total = new Map(rows.filter((r) => r.metric === "total").map((r) => [r.day, r]));
  const rest = rows.filter((r) => r.metric !== "total").map((r) => [r.day, r.metric, r.k1, r.k2, r.views, r.visitors]);
  await transaction(async (run) => {
    await run("INSERT INTO event_days (day, metric, k1, k2, views, visitors) VALUES ?", [days.map((d) => [d, "total", "", "", total.get(d)?.views ?? 0, total.get(d)?.visitors ?? 0])]);
    for (let i = 0; i < rest.length; i += 1000) {
      // Two spellings the events table keeps apart can be the same key here (a trailing space): add them up.
      await run("INSERT INTO event_days (day, metric, k1, k2, views, visitors) VALUES ? ON DUPLICATE KEY UPDATE views = views + VALUES(views), visitors = visitors + VALUES(visitors)", [rest.slice(i, i + 1000)]);
    }
  });
}

/** The same rows as measure() without filters, but finished days come from the summary, made the first time they are asked for. */
async function measureUnfiltered(from: string, to: string): Promise<Measure[]> {
  const openDay = isoDay(Date.now() - SETTLE_MS); // the first day that is not over yet
  const finished: string[] = [];
  for (let ms = midnight(from); ms <= midnight(to) && isoDay(ms) < openDay; ms += DAY_MS) finished.push(isoDay(ms));

  const parts: Promise<Measure[]>[] = [];
  if (to >= openDay) parts.push(measure(spanOf(from > openDay ? from : openDay, to), {}, HOME));
  if (finished.length) {
    const saved = await query<RowDataPacket>("SELECT day, views, visitors FROM event_days WHERE metric = 'total' AND k1 = '' AND k2 = '' AND day IN (?)", [finished]);
    const done = new Set(saved.map((r) => String(r.day)));
    const missing = finished.filter((d) => !done.has(d));
    if (done.size) {
      parts.push(Promise.resolve(saved.map((r) => ({ day: String(r.day), metric: "total", k1: "", k2: "", views: N(r.views), visitors: N(r.visitors) }))));
      parts.push(
        query<RowDataPacket>("SELECT metric, k1, k2, SUM(views) AS pv, SUM(visitors) AS v FROM event_days WHERE day IN (?) AND metric <> 'total' GROUP BY metric, k1, k2", [[...done]]).then((rows) =>
          rows.map((r) => ({ day: "", metric: String(r.metric), k1: String(r.k1), k2: String(r.k2), views: N(r.pv), visitors: N(r.v) })),
        ),
      );
    }
    if (missing.length) {
      parts.push(
        measure(spanOf(missing[0], missing[missing.length - 1]), {}, HOME).then(async (rows) => {
          const wanted = new Set(missing);
          const fresh = rows.filter((r) => wanted.has(r.day));
          // Not saved only means it is counted again next time. 1062 = another request saved the same day first.
          await saveDays(missing, fresh).catch((err) => {
            if ((err as { errno?: number }).errno !== 1062) console.warn("[analytics] daily summary not saved:", (err as Error).message);
          });
          return fresh;
        }),
      );
    }
  }
  return (await Promise.all(parts)).flat();
}

export async function getAnalytics(input: AnalyticsQuery = {}): Promise<Analytics> {
  const range = dayRange(input);
  const f = input.filters ?? {};
  if (!dbConfigured()) return emptyAnalytics(range, f);

  // "How far down the page" only makes sense for one page: the filtered one, or else the home page.
  const sectionsPath = f.page && !f.page.endsWith("/*") ? f.page : HOME;
  const filtered = Object.values(f).some(Boolean);
  const rows = filtered ? await measure(spanOf(range.from, range.to), f, sectionsPath) : await measureUnfiltered(range.from, range.to);

  // Add the days up: one line per metric and key, most views first (or most visitors, for what counts visitors).
  const sums = new Map<string, Map<string, { k1: string; k2: string; views: number; visitors: number }>>();
  for (const r of rows) {
    const metric = sums.get(r.metric) ?? new Map();
    sums.set(r.metric, metric);
    const key = `${r.k1}\n${r.k2}`;
    const sum = metric.get(key) ?? { k1: r.k1, k2: r.k2, views: 0, visitors: 0 };
    metric.set(key, { ...sum, views: sum.views + r.views, visitors: sum.visitors + r.visitors });
  }
  const top = (metric: string, by: "views" | "visitors" = "views") =>
    [...(sums.get(metric)?.values() ?? [])].sort((a, b) => b[by] - a[by] || (a.k1 < b.k1 ? -1 : a.k1 > b.k1 ? 1 : a.k2 < b.k2 ? -1 : 1));

  const pageRows: Row[] = top("page").slice(0, 200).map((r) => ({ label: r.k1, views: r.views, visitors: r.visitors }));
  const blogIndex = pageRows.find((p) => p.label === "/blog" || p.label === "/blog/");
  const came = top("source");
  /** Adds up page views under a name taken from where the visitor came from; an empty name is skipped. */
  const sumBy = (name: (ref: string, utm: string) => string) => {
    const byName = new Map<string, number>();
    for (const r of came) {
      const label = name(r.k1, r.k2);
      if (label) byName.set(label, (byName.get(label) ?? 0) + r.views);
    }
    return [...byName].map(([label, views]) => ({ label, views })).sort((a, b) => b.views - a.views);
  };
  const form = (event: string) => top("form").find((r) => r.k1 === event)?.visitors ?? 0;
  const total = top("total")[0];
  return {
    ...range,
    filters: f,
    totals: { pageviews: total?.views ?? 0, visitors: total?.visitors ?? 0 },
    perDay: rows
      .filter((r) => r.metric === "total" && r.views > 0)
      .map((r) => ({ day: r.day, pageviews: r.views, visitors: r.visitors }))
      .sort((a, b) => (a.day < b.day ? -1 : 1)),
    pages: pageRows,
    blog: { index: { views: blogIndex?.views ?? 0, visitors: blogIndex?.visitors ?? 0 }, posts: pageRows.filter((p) => /^\/blog\/[^/]+$/.test(p.label)) },
    referrers: sumBy((ref) => ref || "direct / unknown").slice(0, 15),
    campaigns: sumBy((_, utm) => utm).slice(0, 10),
    sources: sumBy(sourceGroup),
    devices: top("device").slice(0, 5).map((r) => ({ label: r.k1, views: r.views })),
    browsers: top("browser").slice(0, 12).map((r) => ({ label: r.k1 || "Unknown", views: r.views })),
    systems: top("os").slice(0, 12).map((r) => ({ label: r.k1 || "Unknown", views: r.views })),
    countries: top("country").map((r) => ({ code: r.k1, label: r.k1 ? countryName(r.k1) : "Unknown", views: r.views })),
    sections: top("section", "visitors").map((r) => ({ section: r.k1, visitors: r.visitors })),
    sectionsPage: { path: sectionsPath, visitors: top("sections_page")[0]?.visitors ?? 0 },
    clicks: top("click").slice(0, 25).map((r) => ({ event: r.k1, where: r.k2, count: r.views })),
    form: { started: form("form_start"), submitted: form("form_submit"), succeeded: form("form_success") },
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
