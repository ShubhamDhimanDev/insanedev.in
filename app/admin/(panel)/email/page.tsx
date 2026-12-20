import Link from "next/link";
import { addSuppressedAction, approveQueuedAction, discardQueuedAction, removeSuppressedAction, sendEmailAction } from "../../actions";
import { Badge, PageHead, when } from "../../_components/bits";
import { AdminForm, SubmitButton, TextArea, TextField } from "../../_components/ui";
import { requireAdmin } from "@/lib/server/auth";
import { listSentMail } from "@/lib/server/mail";
import { listQueue } from "@/lib/server/mailqueue";
import { getSmtpView } from "@/lib/server/smtp";
import { listSuppressed } from "@/lib/server/suppression";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function EmailPage() {
  await requireAdmin();
  const [smtp, sent, queue, blocked] = await Promise.all([getSmtpView(), listSentMail(30), listQueue("pending"), listSuppressed()]);
  return (
    <>
      <PageHead title="Email">Send a message from your own address. Everything you send, from here or through Claude, is listed below.</PageHead>

      {queue.length ? (
        <div className="adm-card mb-6">
          <h2>Waiting for your approval ({queue.length})</h2>
          <p className="adm-hint">Written by Claude. Nothing here has been sent. Edit it if you like, then send it or discard it.</p>
          <div className="adm-stack">
            {queue.map((q) => (
              <AdminForm key={q.id} action={approveQueuedAction} className="adm-card">
                <input type="hidden" name="id" value={q.id} />
                <p className="text-sm">
                  <Badge>{q.kind === "reply" ? "reply" : "first contact"}</Badge> to <b>{q.to.join(", ")}</b> · queued {when(q.createdAt)} UTC
                  {q.leadId ? (
                    <>
                      {" · "}
                      <Link className="link" href={`/admin/leads/${q.leadId}`}>
                        lead
                      </Link>
                    </>
                  ) : null}
                </p>
                {q.error ? <p className="adm-msg adm-msg-err">Last attempt failed: {q.error}</p> : null}
                <TextField name="subject" label="Subject" defaultValue={q.subject} required />
                <TextArea name="body" label="Message" rows={10} defaultValue={q.body} required hint={q.kind === "outreach" ? "Your opt-out line is added at the end automatically." : "Your signature is added at the end."} />
                <div className="flex flex-wrap gap-3">
                  <SubmitButton pending="Sending…">Send it</SubmitButton>
                  <button type="submit" formAction={discardQueuedAction} className="btn btn-outline btn-sm">
                    Discard
                  </button>
                </div>
              </AdminForm>
            ))}
          </div>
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

      <div className="adm-card adm-scroll mt-6">
        <h2>Sent mail</h2>
        {sent.length === 0 ? (
          <p className="text-muted">Nothing sent yet.</p>
        ) : (
          <table className="adm-table">
            <thead>
              <tr>
                <th>When (UTC)</th>
                <th>To</th>
                <th>Subject</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {sent.map((m) => (
                <tr key={m.id}>
                  <td className="text-muted">{when(m.at)}</td>
                  <td>
                    {m.to.join(", ")}
                    <br />
                    <small className="text-muted">via {m.via === "mcp" ? "Claude" : m.via === "outreach" ? "Claude (first contact)" : m.via}</small>
                  </td>
                  <td>
                    {m.leadId ? (
                      <Link className="link" href={`/admin/leads/${m.leadId}`}>
                        {m.subject}
                      </Link>
                    ) : (
                      m.subject
                    )}
                  </td>
                  <td>
                    <Badge kind={m.status}>{m.status}</Badge>
                    {m.error ? <small className="block text-muted">{m.error}</small> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="adm-card mt-6">
        <h2>Do not contact</h2>
        <p className="adm-hint">Nothing is ever sent to these addresses, by you or Claude. Claude can add to this list (when someone says stop) but only you can remove an address.</p>
        <AdminForm action={addSuppressedAction}>
          <div className="flex flex-wrap items-end gap-3">
            <TextField name="email" label="Email address" type="email" required />
            <TextField name="reason" label="Reason (optional)" />
            <SubmitButton pending="Adding…" className="btn btn-outline btn-sm">
              Add
            </SubmitButton>
          </div>
        </AdminForm>
        {blocked.length ? (
          <table className="adm-table mt-4">
            <tbody>
              {blocked.map((b) => (
                <tr key={b.email}>
                  <td>{b.email}</td>
                  <td className="text-muted">{b.reason}</td>
                  <td className="text-muted">{when(b.createdAt)}</td>
                  <td>
                    <form action={removeSuppressedAction}>
                      <input type="hidden" name="email" value={b.email} />
                      <button className="btn btn-outline btn-sm">Remove</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mt-3 text-muted">Nobody yet.</p>
        )}
      </div>
    </>
  );
}
