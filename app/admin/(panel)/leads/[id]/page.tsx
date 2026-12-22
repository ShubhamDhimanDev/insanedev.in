import Link from "next/link";
import { notFound } from "next/navigation";
import { addNoteAction, deleteLeadAction, sendEmailAction, setFollowUpAction, setLeadStatusAction } from "../../../actions";
import { Badge, PageHead, when } from "../../../_components/bits";
import { AdminForm, Confirm, SubmitButton, TextArea, TextField } from "../../../_components/ui";
import { requireAdmin } from "@/lib/server/auth";
import { getLead, LEAD_STATUSES } from "@/lib/server/leads";
import { getSmtpView } from "@/lib/server/smtp";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function LeadPage({ params }: PageProps<"/admin/leads/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [lead, smtp] = await Promise.all([getLead(id), getSmtpView()]);
  if (!lead) notFound();
  const first = lead.name.split(" ")[0];
  return (
    <>
      <PageHead
        title={lead.name}
        actions={
          <>
            <Badge kind={lead.status}>{lead.status}</Badge>
            <a href={`mailto:${lead.email}`} className="btn btn-outline btn-sm">
              {lead.email}
            </a>
          </>
        }
      >
        {lead.source === "manual" ? "Added by hand" : "From the contact form"} · {when(lead.receivedAt)} UTC
      </PageHead>

      <div className="adm-cols">
      <div className="adm-col">
        <div className="adm-card">
          <h2>Enquiry</h2>
          <dl className="adm-two text-[0.95rem]">
            <div>
              <dt className="text-muted">Needs</dt>
              <dd>{lead.types.join(", ")}</dd>
            </div>
            <div>
              <dt className="text-muted">Budget</dt>
              <dd>{lead.budget || "—"}</dd>
            </div>
            <div>
              <dt className="text-muted">Start</dt>
              <dd>{lead.when || "—"}</dd>
            </div>
            <div>
              <dt className="text-muted">Link</dt>
              <dd>{lead.link ? <a className="link" href={lead.link} rel="noopener noreferrer" target="_blank">{lead.link}</a> : "—"}</dd>
            </div>
            {lead.utm ? (
              <div className="md:col-span-2">
                <dt className="text-muted">Came from</dt>
                <dd>{Object.entries(lead.utm).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(" · ") || "—"}</dd>
              </div>
            ) : null}
          </dl>
          <p className="adm-pre mt-4 border-t border-line pt-4">{lead.goal}</p>
        </div>

        <div className="adm-card">
          <h2>Reply by email</h2>
          {smtp.source === "none" ? (
            <p className="text-muted">
              Email is not set up. <Link className="link" href="/admin/smtp">Add your SMTP settings</Link> to reply from here, or use the address button above.
            </p>
          ) : (
            <AdminForm action={sendEmailAction}>
              <input type="hidden" name="leadId" value={lead.id} />
              <TextField name="to" label="To" defaultValue={lead.email} required />
              <TextField name="subject" label="Subject" defaultValue={`Re: your project enquiry`} required />
              <TextArea name="body" label="Message" rows={9} defaultValue={`Hi ${first},\n\nThanks for getting in touch about your project.\n\n`} required />
              <div>
                <SubmitButton pending="Sending…">Send email</SubmitButton>
              </div>
            </AdminForm>
          )}
        </div>

        <div className="adm-card">
          <h2>Notes and history</h2>
          <AdminForm action={addNoteAction}>
            <input type="hidden" name="id" value={lead.id} />
            <TextArea name="text" label="Add a note" rows={3} />
            <div>
              <SubmitButton>Add note</SubmitButton>
            </div>
          </AdminForm>
          <ul className="mt-5 flex flex-col gap-3">
            {[...lead.notes].reverse().map((n) => (
              <li key={n.id} className={`adm-note adm-note-${n.kind}`}>
                <small>{when(n.at)} UTC</small>
                <p className="adm-pre">{n.text}</p>
              </li>
            ))}
            <li className="adm-note">
              <small>{when(lead.receivedAt)} UTC</small>
              <p>Lead received.</p>
            </li>
          </ul>
        </div>

      </div>
      <div className="adm-col">
        <div className="adm-card">
          <h2>Status and follow-up</h2>
          <div className="adm-actions">
            {LEAD_STATUSES.map((s) => (
              <form action={setLeadStatusAction} key={s}>
                <input type="hidden" name="id" value={lead.id} />
                <input type="hidden" name="status" value={s} />
                <button className={`btn btn-sm ${s === lead.status ? "btn-primary" : "btn-outline"}`} aria-pressed={s === lead.status}>
                  {s}
                </button>
              </form>
            ))}
          </div>
          <AdminForm action={setFollowUpAction} className="mt-5">
            <input type="hidden" name="id" value={lead.id} />
            <div className="flex flex-wrap items-end gap-3">
              <TextField name="date" label="Follow up on" type="date" defaultValue={lead.followUpAt ?? ""} hint="Clear the date to remove the reminder." />
              <SubmitButton>Save date</SubmitButton>
            </div>
          </AdminForm>
        </div>

        <Confirm label="Delete lead…">
          <p>This moves the enquiry and all its notes to the Trash. To remove someone’s data for good, for example because they asked, also press Delete forever there.</p>
          <form action={deleteLeadAction}>
            <input type="hidden" name="id" value={lead.id} />
            <button className="btn btn-sm" style={{ background: "var(--error)", color: "#111214" }}>
              Yes, delete this lead
            </button>
          </form>
        </Confirm>
      </div>
      </div>
    </>
  );
}
