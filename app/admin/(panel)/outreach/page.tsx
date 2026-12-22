import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHead, Pager } from "../../_components/bits";
import { OutreachList } from "./OutreachList";
import { SendAll } from "./SendAll";
import { requireAdmin } from "@/lib/server/auth";
import { outreachDailyLimit, outreachLeftToday } from "@/lib/server/mail";
import { listOutreach, listWaiting, OUTREACH_VIEWS, outreachCounts, type OutreachView } from "@/lib/server/mailqueue";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const PER_PAGE = 20;
const LABELS: Record<OutreachView, string> = { current: "Current", waiting: "Waiting", sent: "Sent", archived: "Archived" };

export default async function OutreachPage({ searchParams }: PageProps<"/admin/outreach">) {
  await requireAdmin();
  const sp = await searchParams;
  const view = OUTREACH_VIEWS.find((v) => v === sp.view) ?? "current";
  const href = (v: OutreachView, n = 1) => {
    const q = new URLSearchParams();
    if (v !== "current") q.set("view", v);
    if (n > 1) q.set("page", String(n));
    return `/admin/outreach${q.size ? `?${q}` : ""}`;
  };

  const [counts, left, queue] = await Promise.all([outreachCounts(), outreachLeftToday(), listWaiting("outreach")]);
  const total = counts[view];
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const asked = Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10);
  const page = Number.isFinite(asked) && asked >= 1 ? asked : 1;
  // Handling the last email on a page can leave you past the end: go to the last page.
  if (page > pages) redirect(href(view, pages));
  const offset = (page - 1) * PER_PAGE;
  const rows = await listOutreach(view, PER_PAGE, offset);

  return (
    <>
      <PageHead title="Outreach" actions={<SendAll left={left} emails={queue.map((q) => ({ id: q.id, subject: q.subject, to: [...q.to, ...q.cc].join(", ") }))} />}>
        First-contact emails written by Claude, in the order they will be sent. Nothing goes out until you press Send or tell Claude to send. {left} of {outreachDailyLimit()} can still go out in the current 24 hours.
      </PageHead>

      <nav className="adm-tabs" aria-label="Filter by status">
        {OUTREACH_VIEWS.map((v) => (
          <Link key={v} href={href(v)} aria-current={v === view ? "page" : undefined}>
            {LABELS[v]} <span className="opacity-70">{counts[v]}</span>
          </Link>
        ))}
      </nav>

      <div className="adm-card adm-list">
        {rows.length === 0 ? (
          <p className="text-muted">No emails here.</p>
        ) : (
          <>
            <OutreachList key={`${view}-${page}`} rows={rows} first={offset + 1} waiting={counts.waiting} />
            <Pager page={page} pages={pages} total={total} perPage={PER_PAGE} href={(n) => href(view, n)} prev="← Previous" next="Next →" />
          </>
        )}
      </div>
    </>
  );
}
