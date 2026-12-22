import Link from "next/link";
import type { ReactNode } from "react";
import { PageHead } from "../../_components/bits";
import { Popup } from "../../_components/Popup";
import { FilterBar } from "./FilterBar";
import { analyticsHref, dayRange, DEFAULT_DAYS, FILTER_KEYS, FILTER_LABELS, PAGE_GROUPS, UNKNOWN, type AnalyticsFilters, type FilterKey } from "@/lib/analytics-filter";
import { requireAdmin } from "@/lib/server/auth";
import { filledDays, filterOptions, getAnalytics, type Row } from "@/lib/server/analytics";
import { dbConfigured } from "@/lib/server/db";
import { listPosts } from "@/lib/server/posts";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const RANGES = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 365, label: "1 year" },
] as const;

const n = (v: number) => v.toLocaleString("en-GB");
const shortDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const pct = (part: number, whole: number) => (whole > 0 ? Math.min(100, Math.round((part / whole) * 100)) : 0);

function Meter({ value, max }: { value: number; max: number }) {
  return (
    <span className="adm-meter" aria-hidden="true">
      <i style={{ width: `${pct(value, max)}%` }} />
    </span>
  );
}

function Stat({ value, label, hint }: { value: string; label: string; hint?: string }) {
  return (
    <div className="adm-stat">
      <b>{value}</b>
      <span>{label}</span>
      {hint ? <small className="block text-muted">{hint}</small> : null}
    </div>
  );
}

/** Rows shown in a card; the rest open in a popup. */
const SHOWN = { pages: 8, bars: 6 };

/** Builds the address that turns one filter on, or off when it is already on. */
type Toggle = (key: FilterKey, value: string) => string;

function FilterLink({ href, on, children }: { href: string; on: boolean; children: ReactNode }) {
  return (
    <Link className="adm-filterlink" href={href} scroll={false} aria-current={on ? "true" : undefined} title={on ? "Remove this filter" : "Show only these visits"}>
      {children}
    </Link>
  );
}

function PageTable({ rows, titles, empty, filters, toggle, title }: { rows: Row[]; titles: Map<string, string>; empty: string; filters: AnalyticsFilters; toggle: Toggle; title: string }) {
  if (!rows.length) return <p className="text-muted">{empty}</p>;
  const table = (list: Row[]) => (
    <div className="adm-scroll">
      <table className="adm-table">
        <thead>
          <tr>
            <th>Page</th>
            <th className="adm-col-end">Views</th>
            <th className="adm-col-end">Visitors</th>
          </tr>
        </thead>
        <tbody>
          {list.map((r) => (
            <tr key={r.label}>
              <td>
                <FilterLink href={toggle("page", r.label)} on={filters.page === r.label}>
                  {titles.get(r.label) ?? r.label}
                </FilterLink>{" "}
                <a className="text-muted" href={r.label} target="_blank" rel="noopener" aria-label={`Open ${r.label} in a new tab`}>
                  ↗
                </a>
                {titles.has(r.label) ? <small className="adm-mono block text-muted">{r.label}</small> : null}
              </td>
              <td className="adm-col-end">{n(r.views)}</td>
              <td className="adm-col-end">{n(r.visitors)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return (
    <>
      {table(rows.slice(0, SHOWN.pages))}
      <ShowAll title={title} total={rows.length} shown={SHOWN.pages}>
        {table(rows)}
      </ShowAll>
    </>
  );
}

function ShowAll({ title, total, shown, children }: { title: string; total: number; shown: number; children: ReactNode }) {
  return total > shown ? (
    <div className="mt-3">
      <Popup label={`Show all ${total}`} title={title}>
        {children}
      </Popup>
    </div>
  ) : null;
}

type Bar = { label: string; views: number; value?: string };

/** A list with a bar per row. With `filter`, each name filters the whole page by that row. */
function Bars({ title, rows, filter, filters, toggle }: { title: string; rows: Bar[]; filter?: FilterKey; filters?: AnalyticsFilters; toggle?: Toggle }) {
  if (!rows.length) return <p className="text-muted">No data yet.</p>;
  const max = Math.max(1, ...rows.map((r) => r.views));
  const list = (part: Bar[]) => (
    <ul className="flex flex-col gap-3">
      {part.map((r) => {
        const value = r.value ?? (r.label === "Unknown" ? UNKNOWN : r.label);
        return (
          <li key={r.label}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate">
                {filter && toggle ? (
                  <FilterLink href={toggle(filter, value)} on={filters?.[filter] === value}>
                    {r.label}
                  </FilterLink>
                ) : (
                  r.label
                )}
              </span>
              <b>{n(r.views)}</b>
            </div>
            <Meter value={r.views} max={max} />
          </li>
        );
      })}
    </ul>
  );
  return (
    <>
      {list(rows.slice(0, SHOWN.bars))}
      <ShowAll title={title} total={rows.length} shown={SHOWN.bars}>
        {list(rows)}
      </ShowAll>
    </>
  );
}

type Day = { day: string; pageviews: number; visitors: number };

/** One bar per day, or per 7 days for long ranges, so the bars stay wide enough to read. */
function chartBars(days: Day[]): (Day & { label: string })[] {
  const size = days.length > 100 ? 7 : 1;
  const out: (Day & { label: string })[] = [];
  // Counted from the end, so the newest bar is always a full week.
  for (let end = days.length; end > 0; end -= size) {
    const part = days.slice(Math.max(0, end - size), end);
    const [first, last] = [part[0].day, part[part.length - 1].day];
    out.unshift({
      day: first,
      label: first === last ? shortDay(first) : `${shortDay(first)} to ${shortDay(last)}`,
      pageviews: part.reduce((s, d) => s + d.pageviews, 0),
      visitors: part.reduce((s, d) => s + d.visitors, 0),
    });
  }
  return out;
}

export default async function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  await requireAdmin();
  const sp = await searchParams;
  const param = (key: string) => (typeof sp[key] === "string" ? sp[key].trim().slice(0, 120) : "");

  const filters: AnalyticsFilters = {};
  for (const key of FILTER_KEYS) if (param(key)) filters[key] = param(key);
  const asked = Number(param("days"));
  const preset = param("from") ? null : RANGES.some((r) => r.days === asked) ? asked : DEFAULT_DAYS;
  const { from, to } = preset ? dayRange({ days: preset }) : dayRange({ from: param("from"), to: param("to") });
  const range = preset ? { days: preset } : { from, to };

  const [a, posts] = await Promise.all([getAnalytics({ from, to, filters }), dbConfigured() ? listPosts() : Promise.resolve([])]);
  const options = await filterOptions(a);
  const titles = new Map(posts.map((p) => [`/blog/${p.slug}`, p.title]));

  const here = analyticsHref(range, filters);
  const toggle: Toggle = (key, value) => analyticsHref(range, { ...filters, [key]: filters[key] === value ? undefined : value });
  const active = FILTER_KEYS.filter((k) => filters[k]);
  const nameOf = (key: FilterKey) => {
    const value = filters[key]!;
    const known = [...(key === "page" ? PAGE_GROUPS : []), ...options[key]].find((o) => o.value === value)?.label;
    return titles.get(value) ?? known ?? value;
  };
  const linked = { filters, toggle };

  const bars = chartBars(filledDays(a));
  const peak = Math.max(1, ...bars.map((d) => d.pageviews));
  const blogViews = a.blog.index.views + a.blog.posts.reduce((s, p) => s + p.views, 0);
  const contact = a.sections.find((s) => s.section === "contact")?.visitors ?? 0;
  const homeSections = a.sectionsPage.path === "/";

  return (
    <>
      <PageHead title="Analytics">
        Visits to the public site, counted by the site itself: no cookies, no third-party script, no IP addresses stored (the country is worked out from the IP and only the country code is kept). Kept with no time limit. Days are UTC. Your own admin pages and search-engine bots are not counted.
      </PageHead>

      <nav className="adm-tabs" aria-label="Time range">
        {RANGES.map((r) => (
          <Link key={r.days} href={analyticsHref({ days: r.days }, filters)} scroll={false} aria-current={r.days === preset ? "page" : undefined}>
            {r.label}
          </Link>
        ))}
        {preset ? null : (
          <Link href={here} scroll={false} aria-current="page">
            {shortDay(from)} to {shortDay(to)}
          </Link>
        )}
      </nav>

      <FilterBar range={range} from={from} to={to} today={dayRange({}).to} filters={filters} options={options} />

      {active.length ? (
        <p className="adm-chips">
          <span className="text-muted">Showing only</span>
          {active.map((k) => (
            <Link key={k} href={toggle(k, filters[k]!)} scroll={false} aria-label={`Remove the filter ${FILTER_LABELS[k]}: ${nameOf(k)}`}>
              {FILTER_LABELS[k]}: <b>{nameOf(k)}</b> <span aria-hidden="true">✕</span>
            </Link>
          ))}
          <Link className="link" href={analyticsHref(range)} scroll={false}>
            Clear all
          </Link>
        </p>
      ) : null}

      {!dbConfigured() ? (
        <p className="adm-msg adm-msg-err">The database is not connected, so visits are not being stored. See the Database page.</p>
      ) : a.totals.pageviews === 0 && active.length ? (
        <div className="adm-card">
          <h2>No visits match these filters</h2>
          <p className="text-muted">Remove a filter above or choose more days.</p>
        </div>
      ) : a.totals.pageviews === 0 ? (
        <div className="adm-card">
          <h2>No visits recorded in this period</h2>
          <p className="text-muted">Visits appear here within seconds. They are not recorded when the visitor has Do Not Track or Global Privacy Control switched on, for crawlers, or when browsing on localhost.</p>
        </div>
      ) : (
        // The key closes an open "Show all" popup when a row in it changes the filters.
        <div className="adm-stack" key={here}>
          <div className="adm-grid">
            <Stat value={n(a.totals.pageviews)} label="page views" />
            <Stat value={n(a.totals.visitors)} label="visitors" hint="a returning person counts once per day" />
            <Stat value={n(blogViews)} label="blog views" hint={`${n(a.blog.posts.length)} post(s) read`} />
            {homeSections ? <Stat value={n(contact)} label="reached the contact section" hint={`${pct(contact, a.sectionsPage.visitors)}% of home page visitors`} /> : null}
            <Stat value={n(a.form.succeeded)} label="enquiries sent" hint={a.form.started ? `${n(a.form.started)} started the form` : undefined} />
          </div>

          <div className="adm-card">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2>{a.days > 100 ? "Visits per 7 days" : "Visits per day"}</h2>
              <p className="adm-legend">
                <span className="adm-legend-pv">page views</span> <span className="adm-legend-v">visitors</span>
              </p>
            </div>
            <div className="adm-bars" role="img" aria-label={`Page views and visitors, ${shortDay(from)} to ${shortDay(to)}. Peak ${n(peak)} page views.`}>
              {bars.map((d) => (
                <div key={d.day} className="adm-bar" title={`${d.label}: ${d.pageviews} views, ${d.visitors} visitors`}>
                  <i className="pv" style={{ height: `${pct(d.pageviews, peak)}%`, minHeight: d.pageviews ? undefined : 0 }} />
                  <i className="v" style={{ height: `${pct(d.visitors, peak)}%`, minHeight: d.visitors ? undefined : 0 }} />
                </div>
              ))}
            </div>
            <div className="adm-bars-axis" aria-hidden="true">
              <span>{shortDay(from)}</span>
              <span>peak {n(peak)}</span>
              <span>{shortDay(to)}</span>
            </div>
          </div>

          <div className="adm-even adm-even-2">
            <div className="adm-card">
              <h2>Blog posts</h2>
              <p className="adm-hint mb-3">
                Blog home page: {n(a.blog.index.views)} {a.blog.index.views === 1 ? "view" : "views"} · {n(a.blog.index.visitors)} {a.blog.index.visitors === 1 ? "visitor" : "visitors"}
              </p>
              <PageTable title="Blog posts" rows={a.blog.posts} titles={titles} empty="No blog post was read in this period." {...linked} />
            </div>
            <div className="adm-card">
              <h2>All pages</h2>
              <p className="adm-hint mb-3">Choose a page to see only its visits. The arrow opens the page itself.</p>
              <PageTable title="All pages" rows={a.pages} titles={titles} empty="No pages yet." {...linked} />
            </div>
          </div>

          <div className="adm-even">
            <div className="adm-card">
              <h2>Traffic sources</h2>
              <Bars title="Traffic sources" rows={a.sources} filter="source" {...linked} />
              <p className="adm-hint mt-3">Page views, counted under the place the visitor came from that day.</p>
            </div>
            <div className="adm-card">
              <h2>Referring sites</h2>
              <Bars title="Referring sites" rows={a.referrers} />
              {a.campaigns.length ? (
                <>
                  <h3 className="mt-5 mb-2 font-semibold">Campaign tags (utm_source)</h3>
                  <Bars title="Campaign tags" rows={a.campaigns} />
                </>
              ) : null}
            </div>
            <div className="adm-card">
              <h2>Countries</h2>
              <Bars title="Countries" rows={a.countries.map((c) => ({ ...c, value: c.code || UNKNOWN }))} filter="country" {...linked} />
              <p className="adm-hint mt-3">A best guess from the visitor&apos;s IP address, which is not stored. VPNs and company networks can show another country.</p>
            </div>
            <div className="adm-card">
              <h2>Devices</h2>
              <Bars title="Devices" rows={a.devices} filter="device" {...linked} />
            </div>
            <div className="adm-card">
              <h2>Browsers</h2>
              <Bars title="Browsers" rows={a.browsers} filter="browser" {...linked} />
            </div>
            <div className="adm-card">
              <h2>Operating systems</h2>
              <Bars title="Operating systems" rows={a.systems} filter="os" {...linked} />
              <p className="adm-hint mt-3">Browser and system names only, no versions. Visits recorded before 20 December 2026, 17:51 UTC show as Unknown.</p>
            </div>
          </div>

          <div className="adm-even adm-even-2">
            <div className="adm-card">
              <h2>{homeSections ? "How far down the home page" : "How far down this page"}</h2>
              {a.sections.length ? (
                <ul className="adm-split">
                  {a.sections.map((s) => (
                    <li key={s.section}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span>{s.section}</span>
                        <b>{pct(s.visitors, a.sectionsPage.visitors)}%</b>
                      </div>
                      <Meter value={s.visitors} max={a.sectionsPage.visitors} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted">No data yet.</p>
              )}
              <p className="adm-hint mt-3">Share of the page&apos;s visitors who scrolled each section into view.</p>
            </div>

            <div className="adm-card">
              <h2>Clicks</h2>
              {a.clicks.length ? (
                <ul className="adm-split">
                  {a.clicks.map((c) => (
                    <li key={`${c.event}:${c.where}`} className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate">
                        {c.event}
                        {c.where ? <small className="text-muted"> · {c.where}</small> : null}
                      </span>
                      <b>{n(c.count)}</b>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted">No clicks on tracked buttons yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
