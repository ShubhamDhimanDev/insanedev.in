import Link from "next/link";
import { addSuppressedAction, approveQueuedAction, discardQueuedAction, removeSuppressedAction, sendEmailAction } from "../../actions";
import { Popup } from "../../_components/Popup";
import { Badge, PageHead, when } from "../../_components/bits";
import { AdminForm, SubmitButton, TextArea, TextField } from "../../_components/ui";
import { requireAdmin } from "@/lib/server/auth";
import { countSentMail, listSentMail } from "@/lib/server/mail";
import { listWaiting, outreachCounts } from "@/lib/server/mailqueue";
import { getSmtpView } from "@/lib/server/smtp";
import { listSuppressed } from "@/lib/server/suppression";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function EmailPage() {
  await requireAdmin();
  const [smtp, sent, sentTotal, queue, outreach, blocked] = await Promise.all([getSmtpView(), listSentMail(5), countSentMail(), listWaiting("reply"), outreachCounts(), listSuppressed()]);
  return (
    <>
      <PageHead title="Email">Send a message from your own address. Everything you send, from here or through Claude, is kept in the sent list.</PageHead>

      <div className="adm-cols">
      <div className="adm-col">
      {outreach.waiting ? (
        <p className="adm-msg adm-msg-ok">
          {outreach.waiting} first-contact email{outreach.waiting === 1 ? " is" : "s are"} waiting on the{" "}
          <Link className="link" href="/admin/outreach">
            Outreach page
          </Link>
          .
        </p>
      ) : null}
      {queue.length ? (
        <div className="adm-card">
          <h2>Replies waiting for your approval ({queue.length})</h2>
          <p className="adm-hint">Written by Claude. Nothing here has been sent. Review one to edit, send or discard it.</p>
          <ul className="mt-2 flex flex-col">
            {queue.map((q) => (
              <li key={q.id} className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-b-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{q.subject}</p>
                  <p className="truncate text-sm text-muted">
                    {q.to.join(", ")} · {when(q.createdAt)}
                  </p>
                  {q.error ? <p className="text-sm text-error">Last attempt failed: {q.error}</p> : null}
                </div>
                <Popup label="Review" title={`Reply to ${q.to.join(", ")}`} ariaLabel={`Review “${q.subject}”`} className="adm-row-btn adm-row-btn-primary shrink-0">
                  <AdminForm action={approveQueuedAction}>
                    <input type="hidden" name="id" value={q.id} />
                    {q.leadId ? (
                      <p className="text-sm">
                        <Link className="link" href={`/admin/leads/${q.leadId}`}>
                          Open the lead
                        </Link>
                      </p>
                    ) : null}
                    {q.error ? <p className="adm-msg adm-msg-err">Last attempt failed: {q.error}</p> : null}
                    <TextField name="subject" label="Subject" defaultValue={q.subject} required />
                    <TextArea name="body" label="Message" rows={10} defaultValue={q.body} required hint="Your signature is added at the end." />
                    <div className="flex flex-wrap gap-3">
                      <SubmitButton pending="Sending…">Send it</SubmitButton>
                      <button type="submit" formAction={discardQueuedAction} className="btn btn-outline btn-sm">
                        Discard
                      </button>
                    </div>
                  </AdminForm>
                </Popup>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {smtp.source === "none" ? (
        <p className="adm-msg adm-msg-err">
          SMTP is not set up. <Link className="link" href="/admin/smtp">Add it first</Link>, then come back to send.
        </p>
      ) : (
        <div className="adm-card">
          <h2>Compose</h2>
          <AdminForm action={sendEmailAction}>
            <TextField name="to" label="To" placeholder="name@example.com" hint="Up to 5 addresses, separated by commas." required />
            <TextField name="cc" label="Cc (optional)" />
            <TextField name="subject" label="Subject" required />
            <TextArea name="body" label="Message" rows={10} hint="Plain text. Your signature (set on the SMTP page) is added at the end." required />
            <div>
              <SubmitButton pending="Sending…">Send email</SubmitButton>
            </div>
          </AdminForm>
        </div>
      )}

      </div>

      <div className="adm-col">
      <div className="adm-card">
        <div className="flex items-baseline justify-between gap-3">
          <h2>Recently sent</h2>
          {sentTotal ? <span className="adm-hint">{sentTotal} total</span> : null}
        </div>
        {sent.length === 0 ? (
          <p className="text-muted">Nothing sent yet.</p>
        ) : (
          <ul className="flex flex-col">
            {sent.map((m) => (
              <li key={m.id} className="flex items-start justify-between gap-3 border-b border-line py-3 first:pt-0 last:border-b-0">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{m.subject}</p>
                  <p className="truncate text-sm text-muted">
                    {m.to.join(", ")} · {when(m.at)}
                  </p>
                </div>
                <Badge kind={m.status}>{m.status}</Badge>
              </li>
            ))}
          </ul>
        )}
        {sentTotal ? (
          <p className="mt-4">
            <Link href="/admin/email/sent" className="btn btn-outline btn-sm">
              All sent mail ({sentTotal}) →
            </Link>
          </p>
        ) : null}
      </div>

      <div className="adm-card">
        <div className="flex items-start justify-between gap-3">
          <h2>Do not contact</h2>
          <Popup label="Add address" title="Never email this address" className="adm-row-btn shrink-0">
        <AdminForm action={addSuppressedAction}>
          <TextField name="email" label="Email address" type="email" required />
          <TextField name="reason" label="Reason (optional)" />
          <div>
            <SubmitButton pending="Adding…" className="btn btn-primary btn-sm">
              Add to list
            </SubmitButton>
          </div>
        </AdminForm>
          </Popup>
        </div>
        <p className="adm-hint">Nothing is ever sent to these addresses, by you or Claude. Claude can add to this list (when someone says stop) but only you can remove an address.</p>
        {blocked.length ? (
          <ul className="mt-4 flex flex-col">
            {blocked.map((b) => (
              <li key={b.email} className="flex items-center justify-between gap-3 border-b border-line py-3 first:pt-0 last:border-b-0">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{b.email}</p>
                  <p className="truncate text-sm text-muted">
                    {[b.reason, when(b.createdAt)].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <form action={removeSuppressedAction}>
                  <input type="hidden" name="email" value={b.email} />
                  <button className="adm-row-btn">Remove</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-muted">Nobody yet.</p>
        )}
      </div>
      </div>
      </div>
    </>
  );
}
