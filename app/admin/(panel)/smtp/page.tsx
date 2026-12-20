import { saveSmtpAction, testEmailAction, verifySmtpAction } from "../../actions";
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
      <PageHead title="SMTP (outgoing email)">
        Used to email you when an enquiry arrives, and to send mail from the Email page. Not available to Claude: it can send mail, but it can never read or change these settings.
      </PageHead>

      {s.source === "env" ? (
        <p className="adm-msg adm-msg-ok mb-4">Currently using the SMTP_* values from your environment. Saving here overrides them.</p>
      ) : null}
      {s.passwordUnreadable ? (
        <p className="adm-msg adm-msg-err mb-4">
          The saved password can no longer be read (ADMIN_PASSWORD or ADMIN_SESSION_SECRET changed). Enter it again.
        </p>
      ) : null}

      <div className="adm-card">
        <AdminForm action={saveSmtpAction}>
          <div className="adm-two">
            <TextField name="host" label="SMTP host" defaultValue={s.host} placeholder="smtp.hostinger.com" required />
            <TextField name="port" label="Port" type="number" defaultValue={s.port} hint="587 (STARTTLS) or 465 (SSL)." required />
          </div>
          <Check name="secure" label="Use SSL/TLS from the start (port 465)" defaultChecked={s.secure} hint="Leave off for port 587." />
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
          <div>
            <SubmitButton>Save SMTP settings</SubmitButton>
          </div>
        </AdminForm>
      </div>

      <div className="adm-card mt-6">
        <h2>Check it works</h2>
        <div className="adm-stack">
          <AdminForm action={verifySmtpAction}>
            <div>
              <SubmitButton pending="Connecting…" className="btn btn-outline btn-sm">
                Check connection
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
    </>
  );
}
