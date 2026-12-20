import Link from "next/link";
import { Badge, day, PageHead } from "../../_components/bits";
import { requireAdmin } from "@/lib/server/auth";
import { LEAD_STATUSES, leadCounts, listLeads, type LeadStatus } from "@/lib/server/leads";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function Leads({ searchParams }: PageProps<"/admin/leads">) {
  await requireAdmin();
  const sp = await searchParams;
  const status = LEAD_STATUSES.find((s) => s === sp.status);
  const due = sp.due === "1";
  const query = typeof sp.q === "string" ? sp.q : "";
  const [leads, counts] = await Promise.all([listLeads({ status, dueOnly: due, query }), leadCounts()]);
  const tab = (href: string, label: string, n: number, active: boolean) => (
    <Link href={href} aria-current={active ? "page" : undefined}>
      {label} {n}
    </Link>
  );
  return (
    <>
      <PageHead
        title="Leads"
        actions={
          <>
            {/* A file download, not a page: a plain link is right here. */}
            <a href="/admin/leads/export" download className="btn btn-outline btn-sm">
              Export CSV
            </a>
            <Link href="/admin/leads/new" className="btn btn-primary btn-sm">
              Add a lead
            </Link>
          </>
        }
      >
        Every enquiry from the contact form lands here, even if email is not set up.
      </PageHead>

      <nav className="adm-tabs" aria-label="Filter by status">
        {tab("/admin/leads", "All", counts.all, !status && !due)}
        {counts.due ? tab("/admin/leads?due=1", "Follow-up due", counts.due, due) : null}
        {LEAD_STATUSES.map((s: LeadStatus) => tab(`/admin/leads?status=${s}`, s, counts[s], status === s))}
      </nav>

      <form className="mb-4 flex gap-2" role="search">
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <input name="q" defaultValue={query} className="field adm-input" placeholder="Search name, email, message…" aria-label="Search leads" />
        <button className="btn btn-outline btn-sm">Search</button>
      </form>

      <div className="adm-card adm-scroll">
        {leads.length === 0 ? (
          <p className="text-muted">No leads match.</p>
        ) : (
          <table className="adm-table adm-table-stack">
            <thead>
              <tr>
                <th>Who</th>
                <th>Needs</th>
                <th>Status</th>
                <th>Follow-up</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <td>
                    <Link className="link" href={`/admin/leads/${l.id}`}>
                      {l.name}
                    </Link>
                    <br />
                    <small className="text-muted">{l.email}</small>
                  </td>
                  <td data-label="Needs">
                    {l.types.join(", ")}
                    {l.budget ? (
                      <>
                        <br />
                        <small className="text-muted">Budget: {l.budget}</small>
                      </>
                    ) : null}
                  </td>
                  <td data-label="Status">
                    <Badge kind={l.status}>{l.status}</Badge>
                  </td>
                  <td data-label="Follow-up" className="text-muted">{l.followUpAt ?? "—"}</td>
                  <td data-label="Received" className="text-muted">{day(l.receivedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
