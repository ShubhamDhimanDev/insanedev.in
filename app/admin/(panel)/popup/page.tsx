import { savePopupAction } from "../../actions";
import { PageHead } from "../../_components/bits";
import { AdminForm, Check, SubmitButton, TextArea, TextField } from "../../_components/ui";
import { requireAdmin } from "@/lib/server/auth";
import { readSettings } from "@/lib/server/settings";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function PopupPage() {
  await requireAdmin();
  const { popup, booking } = await readSettings();
  return (
    <>
      <PageHead title="Lead popup">
        A short enquiry form that opens a few seconds after someone lands on the home page, every time, for new and returning visitors. It does not appear on blog posts or other pages. If someone is typing in a field when it is due, it waits.
      </PageHead>
      <div className="adm-card adm-narrow">
        <AdminForm action={savePopupAction}>
          <Check name="enabled" label="Show the popup to new visitors" defaultChecked={popup.enabled} />
          <TextField name="title" label="Headline" defaultValue={popup.title} hint="The first thing a visitor reads. Keep it short and about their problem." />
          <TextArea name="text" label="Text under the headline" defaultValue={popup.text} rows={3} />
          <TextField name="button" label="Send button text" defaultValue={popup.button} />
          <TextField
            name="delaySeconds"
            label="Open after (seconds)"
            type="number"
            defaultValue={String(popup.delaySeconds)}
            hint="0 to 120. A few seconds feels less pushy than opening instantly."
          />
          <div>
            <SubmitButton>Save</SubmitButton>
          </div>
        </AdminForm>
      </div>
      <p className="adm-hint mt-4">
        {booking.enabled && booking.url
          ? "The popup also shows your booking link, so people can book a call instead of writing."
          : "Add a booking link on the Booking link page and the popup will offer it too."}
      </p>
    </>
  );
}
