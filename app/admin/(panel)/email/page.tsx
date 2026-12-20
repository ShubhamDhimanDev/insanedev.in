import Link from "next/link";
import { sendEmailAction } from "../../actions";
import { Badge, PageHead, when } from "../../_components/bits";
import { AdminForm, SubmitButton, TextArea, TextField } from "../../_components/ui";
import { requireAdmin } from "@/lib/server/auth";
import { listSentMail } from "@/lib/server/mail";
import { getSmtpView } from "@/lib/server/smtp";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function EmailPage() {
  await requireAdmin();
  const [smtp, sent] = await Promise.all([getSmtpView(), listSentMail(30)]);
  return (
    <>
      <PageHead title="Email">Send a message from your own address. Everything you send, from here or through Claude, is listed below.</PageHead>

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
                    <small className="text-muted">via {m.via === "mcp" ? "Claude" : m.via}</small>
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
    </>
  );
}
