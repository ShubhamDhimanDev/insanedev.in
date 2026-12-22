import Link from "next/link";
import { notFound } from "next/navigation";
import { outreachEditAction } from "../../../actions";
import { PageHead, when } from "../../../_components/bits";
import { AdminForm, SubmitButton, TextArea, TextField } from "../../../_components/ui";
import { OutreachStatus } from "../status";
import { requireAdmin } from "@/lib/server/auth";
import { mailEnding } from "@/lib/server/mail";
import { getQueued } from "@/lib/server/mailqueue";
import { getSmtpView } from "@/lib/server/smtp";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function OutreachEmailPage({ params }: PageProps<"/admin/outreach/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [mail, smtp] = await Promise.all([getQueued(id), getSmtpView()]);
  if (!mail || mail.kind !== "outreach") notFound();
  const editable = mail.status === "pending" && !mail.archivedAt;
  const ending = mailEnding(smtp, true);
  return (
    <>
      <PageHead
        title="Outreach email"
        actions={
          <Link href="/admin/outreach" className="btn btn-outline btn-sm">
            ← Back to Outreach
          </Link>
        }
      />
      <div className="adm-card">
        <p className="mb-4 text-sm">
          <OutreachStatus mail={mail} /> to <b>{mail.to.join(", ")}</b>
          {mail.cc.length ? <> · cc {mail.cc.join(", ")}</> : null}
          {mail.replyTo ? <> · replies go to {mail.replyTo}</> : null} · {mail.status === "sent" && mail.decidedAt ? `sent ${when(mail.decidedAt)}` : `written ${when(mail.createdAt)}`} UTC
          {mail.leadId && mail.leadName ? (
            <>
              {" · "}
              <Link className="link" href={`/admin/leads/${mail.leadId}`}>
                {mail.leadName}
              </Link>
            </>
          ) : null}
        </p>
        {editable && mail.error ? <p className="adm-msg adm-msg-err mb-4">Last attempt failed: {mail.error}</p> : null}
        {editable ? (
          <AdminForm action={outreachEditAction}>
            <input type="hidden" name="id" value={mail.id} />
            <TextField name="subject" label="Subject" defaultValue={mail.subject} required />
            <TextArea name="body" label="Message" rows={16} defaultValue={mail.body} required hint={<span className="whitespace-pre-line">{`Added at the end automatically:\n${ending}`}</span>} />
            <div className="flex flex-wrap gap-3">
              <SubmitButton name="do" value="save" className="btn btn-outline btn-sm">
                Save
              </SubmitButton>
              <SubmitButton name="do" value="send" pending="Sending…">
                Save and send
              </SubmitButton>
            </div>
          </AdminForm>
        ) : (
          <>
            <h2>{mail.subject}</h2>
            <p className="adm-mail-body">{mail.body}</p>
          </>
        )}
      </div>
    </>
  );
}
