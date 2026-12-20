import Link from "next/link";
import { PageHead } from "../../_components/bits";
import { requireAdmin } from "@/lib/server/auth";
import { filledDays, getAnalytics, type Row } from "@/lib/server/analytics";
import { dbConfigured } from "@/lib/server/db";
import { listPosts } from "@/lib/server/posts";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const RANGES = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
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

function PageTable({ rows, titles, empty }: { rows: Row[]; titles?: Map<string, string>; empty: string }) {
  if (!rows.length) return <p className="text-muted">{empty}</p>;
  return (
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
          {rows.map((r) => (
            <tr key={r.label}>
              <td>
                <a className="link" href={r.label} target="_blank" rel="noopener">
                  {titles?.get(r.label) ?? r.label}
                </a>
                {titles?.get(r.label) ? (
                  <>
                    <br />
                    <small className="adm-mono text-muted">{r.label}</small>
                  </>
                ) : null}
              </td>
              <td className="adm-col-end">{n(r.views)}</td>
              <td className="adm-col-end">{n(r.visitors)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Bars({ rows }: { rows: { label: string; views: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.views));
  if (!rows.length) return <p className="text-muted">No data yet.</p>;
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate">{r.label}</span>
            <b>{n(r.views)}</b>
          </div>
          <Meter value={r.views} max={max} />
        </li>
      ))}
    </ul>
  );
}

export default async function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  await requireAdmin();
  const sp = await searchParams;
  const asked = Number(typeof sp.days === "string" ? sp.days : 30);
  const days = RANGES.some((r) => r.days === asked) ? asked : 30;

  const [a, posts] = await Promise.all([getAnalytics(days), dbConfigured() ? listPosts() : Promise.resolve([])]);
  const titles = new Map(posts.map((p) => [`/blog/${p.slug}`, p.title]));
  const series = filledDays(a);
  const peak = Math.max(1, ...series.map((d) => d.pageviews));
  const blogViews = a.blog.index.views + a.blog.posts.reduce((s, p) => s + p.views, 0);
  const contact = a.sections.find((s) => s.section === "contact")?.visitors ?? 0;

  return (
    <>
      <PageHead title="Analytics">
        Visits to the public site, counted by the site itself: no cookies, no third-party script, no IP addresses stored (the country is worked out from the IP and only the country code is kept). Kept with no time limit. Days are UTC. Your own admin pages and search-engine bots are not counted.
      </PageHead>

      <nav className="adm-tabs" aria-label="Time range">
        {RANGES.map((r) => (
          <Link key={r.days} href={`/admin/analytics?days=${r.days}`} aria-current={r.days === days ? "page" : undefined}>
            {r.label}
          </Link>
        ))}
      </nav>

      {!dbConfigured() ? (
        <p className="adm-msg adm-msg-err">The database is not connected, so visits are not being stored. See the Database page.</p>
      ) : a.totals.pageviews === 0 ? (
        <div className="adm-card">
          <h2>No visits recorded in this period</h2>
          <p className="text-muted">Visits appear here within seconds. They are not recorded when the visitor has Do Not Track or Global Privacy Control switched on, for crawlers, or when browsing on localhost.</p>
        </div>
      ) : (
        <div className="adm-stack">
          <div className="adm-grid">
            <Stat value={n(a.totals.pageviews)} label="page views" />
            <Stat value={n(a.totals.visitors)} label="visitors" hint="a returning person counts once per day" />
            <Stat value={n(blogViews)} label="blog views" hint={`${n(a.blog.posts.length)} post(s) read`} />
            <Stat value={n(contact)} label="reached the contact section" hint={`${pct(contact, a.totals.visitors)}% of visitors`} />
            <Stat value={n(a.form.succeeded)} label="enquiries sent" hint={a.form.started ? `${n(a.form.started)} started the form` : undefined} />
          </div>

          <div className="adm-card">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2>Visits per day</h2>
              <p className="adm-legend">
                <span className="adm-legend-pv">page views</span> <span className="adm-legend-v">visitors</span>
              </p>
            </div>
            <div className="adm-bars" role="img" aria-label={`Page views and visitors per day, ${shortDay(series[0].day)} to ${shortDay(series[series.length - 1].day)}. Peak ${n(peak)} page views.`}>
              {series.map((d) => (
                <div key={d.day} className="adm-bar" title={`${shortDay(d.day)}: ${d.pageviews} views, ${d.visitors} visitors`}>
                  <i className="pv" style={{ height: `${pct(d.pageviews, peak)}%`, minHeight: d.pageviews ? undefined : 0 }} />
                  <i className="v" style={{ height: `${pct(d.visitors, peak)}%`, minHeight: d.visitors ? undefined : 0 }} />
                </div>
              ))}
            </div>
            <div className="adm-bars-axis" aria-hidden="true">
              <span>{shortDay(series[0].day)}</span>
              <span>peak {n(peak)}</span>
              <span>{shortDay(series[series.length - 1].day)}</span>
            </div>
          </div>

          <div className="adm-cols">
            <div className="adm-col">
              <div className="adm-card">
                <h2>Blog posts</h2>
                <p className="adm-hint mb-3">
                  Blog home page: {n(a.blog.index.views)} {a.blog.index.views === 1 ? "view" : "views"} · {n(a.blog.index.visitors)} {a.blog.index.visitors === 1 ? "visitor" : "visitors"}
                </p>
                <PageTable rows={a.blog.posts} titles={titles} empty="No blog post was read in this period." />
              </div>
              <div className="adm-card">
                <h2>All pages</h2>
                <PageTable rows={a.pages.slice(0, 30)} titles={titles} empty="No pages yet." />
              </div>
            </div>

            <div className="adm-col">
              <div className="adm-card">
                <h2>Traffic sources</h2>
                <Bars rows={a.sources} />
                <h3 className="mt-5 mb-2 font-semibold">Referring sites</h3>
                <Bars rows={a.referrers} />
                {a.campaigns.length ? (
                  <>
                    <h3 className="mt-5 mb-2 font-semibold">Campaign tags (utm_source)</h3>
                    <Bars rows={a.campaigns} />
                  </>
                ) : null}
              </div>

              <div className="adm-card">
                <h2>How far down the home page</h2>
                {a.sections.length ? (
                  <ul className="flex flex-col gap-3">
                    {a.sections.map((s) => (
                      <li key={s.section}>
                        <div className="flex items-baseline justify-between gap-3">
                          <span>{s.section}</span>
                          <b>{pct(s.visitors, a.totals.visitors)}%</b>
                        </div>
                        <Meter value={s.visitors} max={a.totals.visitors} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted">No data yet.</p>
                )}
                <p className="adm-hint mt-3">Share of visitors who scrolled each section into view.</p>
              </div>

              <div className="adm-card">
                <h2>Countries</h2>
                <Bars rows={a.countries} />
                <p className="adm-hint mt-3">A best guess from the visitor&apos;s IP address, which is not stored. VPNs and company networks can show another country.</p>
              </div>

              <div className="adm-card">
                <h2>Devices</h2>
                <Bars rows={a.devices} />
              </div>

              <div className="adm-card">
                <h2>Browsers</h2>
                <Bars rows={a.browsers} />
              </div>

              <div className="adm-card">
                <h2>Operating systems</h2>
                <Bars rows={a.systems} />
                <p className="adm-hint mt-3">Browser and system names only, no versions. Visits recorded before these were added show as Unknown.</p>
              </div>

              <div className="adm-card">
                <h2>Clicks</h2>
                {a.clicks.length ? (
                  <ul className="flex flex-col">
                    {a.clicks.map((c) => (
                      <li key={`${c.event}:${c.where}`} className="flex items-baseline justify-between gap-3 border-b border-line py-2 first:pt-0 last:border-b-0">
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
        </div>
      )}
    </>
  );
}
