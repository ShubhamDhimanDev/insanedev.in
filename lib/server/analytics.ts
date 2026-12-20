import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { dbConfigured, query, sqlTime } from "./db";
import { countryName } from "./geo";
import { SOURCE_GROUPS, sourceGroup } from "./sources";

/**
 * Reads the first-party events (lib/server/events.ts) for the admin Analytics page and Claude's get_analytics.
 *
 * "Visitors" is the number of distinct (day, anonymous id) pairs: the id changes every UTC day on purpose, so a person
 * who comes back on another day counts again. Everything is in UTC days.
 */

export type Row = { label: string; views: number; visitors: number };
export type Analytics = {
  days: number;
  from: string; // first day included (UTC date)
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
  sections: { section: string; visitors: number }[]; // visitors who scrolled each home page section into view
  clicks: { event: string; where: string; count: number }[];
  form: { started: number; submitted: number; succeeded: number };
};

const N = (v: unknown) => Number(v ?? 0);
const VISITORS = "COUNT(DISTINCT DATE(ts), vid)"; // vid is only stable within one UTC day

export const emptyAnalytics = (days: number): Analytics => ({
  days,
  from: "",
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
  clicks: [],
  form: { started: 0, submitted: 0, succeeded: 0 },
});

export async function getAnalytics(daysRaw = 30): Promise<Analytics> {
  const days = Math.max(1, Math.min(Math.trunc(daysRaw) || 30, 365));
  if (!dbConfigured()) return emptyAnalytics(days);

  // From 00:00 UTC, (days - 1) days ago, so "1 day" means today so far.
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  const since = sqlTime(start);
  const fromDay = start.toISOString().slice(0, 10);

  const view = "event = 'pageview' AND ts >= ?";
  const [total, perDay, pages, refs, camps, srcs, devs, brs, oss, ctrs, secs, clicks, form] = await Promise.all([
    query<RowDataPacket>(`SELECT COUNT(*) AS pv, ${VISITORS} AS v FROM events WHERE ${view}`, [since]),
    query<RowDataPacket>(`SELECT DATE(ts) AS d, COUNT(*) AS pv, COUNT(DISTINCT vid) AS v FROM events WHERE ${view} GROUP BY d ORDER BY d`, [since]),
    query<RowDataPacket>(`SELECT path, COUNT(*) AS pv, ${VISITORS} AS v FROM events WHERE ${view} GROUP BY path ORDER BY pv DESC, path LIMIT 200`, [since]),
    query<RowDataPacket>(
      `SELECT COALESCE(JSON_UNQUOTE(JSON_EXTRACT(props, '$.ref')), '') AS r, COUNT(*) AS pv FROM events WHERE ${view} GROUP BY r ORDER BY pv DESC LIMIT 15`,
      [since],
    ),
    query<RowDataPacket>(
      `SELECT JSON_UNQUOTE(JSON_EXTRACT(props, '$.utm_source')) AS s, COUNT(*) AS pv FROM events WHERE ${view} AND JSON_EXTRACT(props, '$.utm_source') IS NOT NULL GROUP BY s ORDER BY pv DESC LIMIT 10`,
      [since],
    ),
    // Grouped into Search / Social / ... in code (the lists of known sites live in sources.ts).
    query<RowDataPacket>(
      `SELECT COALESCE(JSON_UNQUOTE(JSON_EXTRACT(props, '$.ref')), '') AS r, COALESCE(JSON_UNQUOTE(JSON_EXTRACT(props, '$.utm_source')), '') AS u, COUNT(*) AS pv
       FROM events WHERE ${view} GROUP BY r, u ORDER BY pv DESC LIMIT 500`,
      [since],
    ),
    query<RowDataPacket>(`SELECT device, COUNT(*) AS pv FROM events WHERE ${view} GROUP BY device ORDER BY pv DESC`, [since]),
    query<RowDataPacket>(`SELECT COALESCE(browser, '') AS b, COUNT(*) AS pv FROM events WHERE ${view} GROUP BY b ORDER BY pv DESC LIMIT 12`, [since]),
    query<RowDataPacket>(`SELECT COALESCE(os, '') AS o, COUNT(*) AS pv FROM events WHERE ${view} GROUP BY o ORDER BY pv DESC LIMIT 12`, [since]),
    query<RowDataPacket>(`SELECT COALESCE(country, '') AS c, COUNT(*) AS pv FROM events WHERE ${view} GROUP BY c ORDER BY pv DESC LIMIT 30`, [since]),
    query<RowDataPacket>(
      `SELECT JSON_UNQUOTE(JSON_EXTRACT(props, '$.section')) AS s, ${VISITORS} AS v FROM events WHERE event = 'section_view' AND ts >= ? GROUP BY s ORDER BY v DESC`,
      [since],
    ),
    query<RowDataPacket>(
      `SELECT event, COALESCE(JSON_UNQUOTE(JSON_EXTRACT(props, '$.where')), '') AS w, COUNT(*) AS n FROM events
       WHERE ts >= ? AND event NOT IN ('pageview', 'section_view', 'theme_toggle') AND event NOT LIKE 'form\\_%' GROUP BY event, w ORDER BY n DESC LIMIT 25`,
      [since],
    ),
    query<RowDataPacket>(`SELECT event, ${VISITORS} AS v FROM events WHERE ts >= ? AND event IN ('form_start', 'form_submit', 'form_success') GROUP BY event`, [since]),
  ]);

  const pageRows: Row[] = pages.map((r) => ({ label: String(r.path), views: N(r.pv), visitors: N(r.v) }));
  const blogIndex = pageRows.find((p) => p.label === "/blog" || p.label === "/blog/");
  const formBy = Object.fromEntries(form.map((r) => [r.event, N(r.v)]));
  const bySource = new Map<string, number>();
  for (const r of srcs) {
    const g = sourceGroup(String(r.r), String(r.u));
    bySource.set(g, (bySource.get(g) ?? 0) + N(r.pv));
  }
  return {
    days,
    from: fromDay,
    totals: { pageviews: N(total[0]?.pv), visitors: N(total[0]?.v) },
    perDay: perDay.map((r) => ({ day: String(r.d), pageviews: N(r.pv), visitors: N(r.v) })),
    pages: pageRows,
    blog: { index: { views: blogIndex?.views ?? 0, visitors: blogIndex?.visitors ?? 0 }, posts: pageRows.filter((p) => /^\/blog\/[^/]+$/.test(p.label)) },
    referrers: refs.map((r) => ({ label: r.r || "direct / unknown", views: N(r.pv) })),
    campaigns: camps.map((r) => ({ label: String(r.s), views: N(r.pv) })),
    sources: SOURCE_GROUPS.filter((g) => bySource.has(g))
      .map((g) => ({ label: g, views: bySource.get(g) ?? 0 }))
      .sort((a, b) => b.views - a.views),
    devices: devs.map((r) => ({ label: String(r.device), views: N(r.pv) })),
    browsers: brs.map((r) => ({ label: String(r.b || "Unknown"), views: N(r.pv) })),
    systems: oss.map((r) => ({ label: String(r.o || "Unknown"), views: N(r.pv) })),
    countries: ctrs.map((r) => ({ code: String(r.c), label: r.c ? countryName(String(r.c)) : "Unknown", views: N(r.pv) })),
    sections: secs.map((r) => ({ section: String(r.s), visitors: N(r.v) })),
    clicks: clicks.map((r) => ({ event: String(r.event), where: String(r.w), count: N(r.n) })),
    form: { started: formBy.form_start ?? 0, submitted: formBy.form_submit ?? 0, succeeded: formBy.form_success ?? 0 },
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
