import { saveSmtpAction, testEmailAction, verifyImapAction, verifySmtpAction } from "../../actions";
import { PageHead } from "../../_components/bits";
import { AdminForm, Check, SubmitButton, TextArea, TextField } from "../../_components/ui";
import { requireAdmin } from "@/lib/server/auth";
import { getSmtpView } from "@/lib/server/smtp";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function SmtpPage() {
  await requireAdmin();
  const s = await getSmtpView();
  return (
    <>
      <PageHead title="Email settings (SMTP and mailbox)">
        Outgoing mail (SMTP) emails you when an enquiry arrives and sends mail from the Email page. The mailbox (IMAP) lets Claude read replies. Claude can send and read mail through these, but can never see or change these settings, and never sees the password.
      </PageHead>

      {s.source === "env" ? (
        <p className="adm-msg adm-msg-ok mb-4">Currently using the SMTP_* values from your environment. Saving here overrides them.</p>
      ) : null}
      {s.passwordUnreadable ? (
        <p className="adm-msg adm-msg-err mb-4">
          The saved password can no longer be read (ADMIN_PASSWORD or ADMIN_SESSION_SECRET changed). Enter it again.
        </p>
      ) : null}

      <div className="adm-cols">
      <div className="adm-card">
        <AdminForm action={saveSmtpAction}>
          <h2>Sending (SMTP)</h2>
          <div className="adm-two">
            <TextField name="host" label="SMTP host" defaultValue={s.host} placeholder="smtp.hostinger.com" required />
            <TextField name="port" label="Port" type="number" defaultValue={s.port} hint="465 (SSL) or 587 (STARTTLS). The encryption type is chosen from the port." required />
          </div>
          <div className="adm-two">
            <TextField name="user" label="Username" defaultValue={s.user} autoComplete="off" />
            <TextField
              name="pass"
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder={s.hasPassword ? "•••••••• (saved, leave empty to keep)" : ""}
              hint="Stored encrypted on the server. It is never shown again."
            />
          </div>
          {s.hasPassword ? <Check name="clearPass" label="Remove the saved password" /> : null}
          <div className="adm-two">
            <TextField name="from" label="From" defaultValue={s.from} placeholder='insanedev.in <hello@insanedev.in>' required />
            <TextField name="notifyTo" label="Send enquiry alerts to" type="email" defaultValue={s.notifyTo} placeholder="you@example.com" />
          </div>
          <TextArea name="signature" label="Signature (optional)" rows={3} defaultValue={s.signature} hint="Added to the end of emails you send from the admin panel or through Claude." />

          <h2 className="border-t border-line pt-5">Mailbox (reading replies)</h2>
          <p className="adm-hint">Uses the same username and password as above. For Hostinger email the host is usually the same as the SMTP host (e.g. mail.yourdomain.com), port 993.</p>
          <div className="adm-two">
            <TextField name="imapHost" label="Incoming mail (IMAP) host" defaultValue={s.imapHost} placeholder="same as SMTP host" />
            <TextField name="imapPort" label="IMAP port" type="number" defaultValue={s.imapPort} hint="993 (SSL, recommended) or 143." />
          </div>

          <h2 className="border-t border-line pt-5">Claude and outreach</h2>
          <TextArea
            name="outreachFooter"
            label="Opt-out line for first-contact emails"
            rows={3}
            defaultValue={s.outreachFooter}
            hint="Added to every outreach email Claude sends. Add your name and business address here too if the rules where your recipients live require it (US and EU/UK senders usually must). Outreach is refused while this is empty."
          />
          <Check
            name="autoReplies"
            label="Let Claude send replies without asking me first"
            defaultChecked={s.autoReplies}
            hint="Off (recommended at first): Claude writes the reply and it waits on the Email page for your OK. On: replies to people who wrote to you go straight out."
          />
          <Check
            name="autoOutreach"
            label="Let Claude send first-contact emails without asking me first"
            defaultChecked={s.autoOutreach}
            hint="Leave this off until you have read a good number of its drafts and trust them. Even when on: at most 15 per day (OUTREACH_DAILY_LIMIT), never to anyone on the do-not-contact list."
          />
          <div>
            <SubmitButton>Save settings</SubmitButton>
          </div>
        </AdminForm>
      </div>

      <div className="adm-card">
        <h2>Check it works</h2>
        <div className="adm-stack">
          <AdminForm action={verifySmtpAction}>
            <div>
              <SubmitButton pending="Connecting…" className="btn btn-outline btn-sm">
                Check connection
              </SubmitButton>
            </div>
          </AdminForm>
          <AdminForm action={verifyImapAction}>
            <div>
              <SubmitButton pending="Connecting…" className="btn btn-outline btn-sm">
                Check mailbox (IMAP)
              </SubmitButton>
            </div>
          </AdminForm>
          <AdminForm action={testEmailAction}>
            <div className="flex flex-wrap items-end gap-3">
              <TextField name="to" label="Send a test email to" type="email" defaultValue={s.notifyTo} />
              <SubmitButton pending="Sending…" className="btn btn-outline btn-sm">
                Send test
              </SubmitButton>
            </div>
          </AdminForm>
        </div>
      </div>
      </div>
    </>
  );
}
