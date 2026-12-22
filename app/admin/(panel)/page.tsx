import Link from "next/link";
import { Badge, day, PageHead } from "../_components/bits";
import { getAnalytics } from "@/lib/server/analytics";
import { pendingCommentCount } from "@/lib/server/comments";
import { requireAdmin } from "@/lib/server/auth";
import { LEAD_STATUSES, leadCounts, listLeads } from "@/lib/server/leads";
import { pendingCount } from "@/lib/server/mailqueue";
import { listPosts } from "@/lib/server/posts";
import { auditSeo } from "@/lib/server/seo";
import { readSettings } from "@/lib/server/settings";
import { getSmtpView } from "@/lib/server/smtp";
import { listTokens } from "@/lib/server/tokens";
import { isIndexable } from "@/lib/seo";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function Dashboard() {
  await requireAdmin();
  const [counts, recent, posts, settings, smtp, audit, tokens, waiting, week, commentsWaiting] = await Promise.all([
    leadCounts(),
    listLeads(),
    listPosts(),
    readSettings(),
    getSmtpView(),
    auditSeo(),
    listTokens(),
    pendingCount(),
    getAnalytics(7),
    pendingCommentCount(),
  ]);
  const open = LEAD_STATUSES.filter((s) => !["won", "lost", "spam"].includes(s)).reduce((n, s) => n + counts[s], 0);
  const warnings = audit.issues.filter((i) => i.level !== "info").length;
  const live = isIndexable(settings.seo.indexing);

  return (
    <>
      <PageHead title="Dashboard">What needs your attention today.</PageHead>

      <div className="adm-grid">
        <Link href="/admin/leads?status=new" className="adm-stat">
          <b>{counts.new}</b>
          <span>new leads</span>
        </Link>
        <Link href="/admin/leads?due=1" className="adm-stat">
          <b>{counts.due}</b>
          <span>follow-ups due</span>
        </Link>
        <Link href="/admin/leads" className="adm-stat">
          <b>{open}</b>
          <span>open leads · {counts.all} total</span>
        </Link>
        <Link href="/admin/posts" className="adm-stat">
          <b>{posts.filter((p) => p.status === "published").length}</b>
          <span>
            published posts · {posts.filter((p) => p.status === "scheduled").length} scheduled · {posts.filter((p) => p.status === "draft").length} drafts
          </span>
        </Link>
        <Link href="/admin/analytics?days=7" className="adm-stat">
          <b>{week.totals.visitors}</b>
          <span>visitors in 7 days · {week.totals.pageviews} page views</span>
        </Link>
        <Link href="/admin/comments?status=pending" className="adm-stat">
          <b>{commentsWaiting}</b>
          <span>comments waiting for approval</span>
        </Link>
        <Link href="/admin/email" className="adm-stat">
          <b>{waiting}</b>
          <span>emails waiting for your approval</span>
        </Link>
      </div>

      <div className="adm-cols adm-cols-even mt-5">
      <div className="adm-card">
        <div className="flex items-baseline justify-between gap-3">
          <h2>Latest leads</h2>
          <Link className="link text-sm" href="/admin/leads">
            All leads
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="text-muted">No leads yet.</p>
        ) : (
          <div className="adm-scroll">
            <table className="adm-table">
              <tbody>
                {recent.slice(0, 6).map((l) => (
                  <tr key={l.id}>
                    <td>
                      <Link className="link" href={`/admin/leads/${l.id}`}>
                        {l.name}
                      </Link>
                      <br />
                      <small className="text-muted">{l.types.join(", ")}</small>
                    </td>
                    <td>
                      <Badge kind={l.status}>{l.status}</Badge>
                    </td>
                    <td className="text-muted">{day(l.receivedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="adm-card">
        <h2>Setup checklist</h2>
        <ul className="flex flex-col gap-2">
          <li>
            {smtp.source !== "none" ? "✅" : "⬜"} Email (SMTP):{" "}
            {smtp.source === "none" ? <Link className="link" href="/admin/smtp">not set up. Enquiries are saved but you get no email.</Link> : <>connected via {smtp.host} · <Link className="link" href="/admin/smtp">settings</Link></>}
          </li>
          <li>
            {settings.booking.enabled && settings.booking.url ? "✅" : "⬜"} Booking link:{" "}
            <Link className="link" href="/admin/booking">{settings.booking.url ? "live on the site" : "not added yet"}</Link>
          </li>
          <li>
            {live ? "✅" : "⬜"} Search indexing:{" "}
            <Link className="link" href="/admin/seo">{live ? "on" : "off (search engines are told to stay away)"}</Link>
          </li>
          <li>
            {warnings === 0 ? "✅" : "⚠️"} SEO check:{" "}
            <Link className="link" href="/admin/seo">{warnings === 0 ? "no problems found" : `${warnings} thing(s) to look at`}</Link>
          </li>
          <li>
            {tokens.length ? "✅" : "⬜"} Claude (MCP):{" "}
            <Link className="link" href="/admin/tokens">{tokens.length ? `${tokens.length} token(s) active` : "create a token to let Claude manage the site"}</Link>
          </li>
        </ul>
      </div>
      </div>
    </>
  );
}
