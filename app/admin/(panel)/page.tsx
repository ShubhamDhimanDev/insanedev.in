import Link from "next/link";
import { Badge, day, PageHead } from "../_components/bits";
import { recentActivity } from "@/lib/server/activity";
import { getAnalytics } from "@/lib/server/analytics";
import { pendingCommentCount } from "@/lib/server/comments";
import { requireAdmin } from "@/lib/server/auth";
import { imagePromptCounts } from "@/lib/server/image-prompts";
import { LEAD_STATUSES, leadCounts, listLeads } from "@/lib/server/leads";
import { outreachCounts, pendingCount } from "@/lib/server/mailqueue";
import { listPosts } from "@/lib/server/posts";
import { auditSeo } from "@/lib/server/seo";
import { readSettings } from "@/lib/server/settings";
import { getSmtpView } from "@/lib/server/smtp";
import { socialCounts } from "@/lib/server/social";
import { taskCounts } from "@/lib/server/tasks";
import { listTokens } from "@/lib/server/tokens";
import { isIndexable } from "@/lib/seo";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

/** "5 min ago", "3 h ago", then the date. */
function ago(iso: string, now: number) {
  const min = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  return min < 1 ? "just now" : min < 60 ? `${min} min ago` : min < 24 * 60 ? `${Math.round(min / 60)} h ago` : day(iso);
}

export default async function Dashboard() {
  await requireAdmin();
  const [counts, recent, posts, settings, smtp, audit, tokens, mailWaiting, week, commentsWaiting, outreach, tasks, prompts, social, activity] = await Promise.all([
    leadCounts(),
    listLeads({ limit: 6 }),
    listPosts(),
    readSettings(),
    getSmtpView(),
    auditSeo(),
    listTokens(),
    pendingCount(),
    getAnalytics({ days: 7 }),
    pendingCommentCount(),
    outreachCounts(),
    taskCounts(),
    imagePromptCounts(),
    socialCounts(),
    recentActivity(),
  ]);
  const now = new Date().getTime();
  const open = LEAD_STATUSES.filter((s) => !["won", "lost", "spam"].includes(s)).reduce((n, s) => n + counts[s], 0);
  const warnings = audit.issues.filter((i) => i.level !== "info").length;
  const live = isIndexable(settings.seo.indexing);
  const booking = Boolean(settings.booking.enabled && settings.booking.url);
  const setupDone = smtp.source !== "none" && booking && live && warnings === 0 && tokens.length > 0;

  const todo = [
    { n: tasks.today, label: "tasks for today", href: "/admin/tasks?view=today" },
    { n: counts.new, label: "new leads", href: "/admin/leads?status=new" },
    { n: counts.due, label: "follow-ups due", href: "/admin/leads?due=1" },
    { n: outreach.waiting, label: "outreach emails to send", href: "/admin/outreach?view=waiting" },
    { n: mailWaiting - outreach.waiting, label: "replies to approve", href: "/admin/email" },
    { n: commentsWaiting, label: "comments to approve", href: "/admin/comments?status=pending" },
    { n: prompts.queue, label: "images to make", href: "/admin/image-prompts" },
    { n: social.draft, label: "social posts to publish", href: "/admin/social" },
  ];
  const waiting = todo.filter((t) => t.n > 0).length;

  const checklist = (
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
  );

  return (
    <>
      <PageHead title="Dashboard">{waiting ? "What needs your attention today, and what changed lately." : "Nothing is waiting for you. Here is what changed lately."}</PageHead>

      <h2 className="adm-section">To do</h2>
      <div className="adm-grid adm-grid-4">
        {todo.map((t) => (
          <Link key={t.label} href={t.href} className={`adm-stat ${t.n > 0 ? "adm-stat-on" : "adm-stat-zero"}`}>
            <b>{t.n}</b>
            <span>{t.label}</span>
          </Link>
        ))}
      </div>

      <h2 className="adm-section mt-6">At a glance</h2>
      <div className="adm-grid">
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
      </div>

      <div className="adm-cols adm-cols-even mt-6">
        <div className="adm-card">
          <h2>Recent activity</h2>
          {activity.length === 0 ? (
            <p className="text-muted">Nothing yet.</p>
          ) : (
            <ul className="adm-activity">
              {activity.map((a) => (
                <li key={a.key}>
                  <div className="min-w-0">
                    <Link className="font-semibold hover:underline" href={a.href}>
                      {a.text}
                    </Link>
                    <small>{a.detail}</small>
                  </div>
                  <time dateTime={a.at}>{ago(a.at, now)}</time>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="adm-col">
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
            {setupDone ? (
              <details>
                <summary className="cursor-pointer">✅ Setup: everything is done</summary>
                <div className="mt-3">{checklist}</div>
              </details>
            ) : (
              <>
                <h2>Setup checklist</h2>
                {checklist}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
