import { saveBookingAction } from "../../actions";
import { PageHead } from "../../_components/bits";
import { AdminForm, Check, SubmitButton, TextField } from "../../_components/ui";
import { requireAdmin } from "@/lib/server/auth";
import { readSettings } from "@/lib/server/settings";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function BookingPage() {
  await requireAdmin();
  const { booking } = await readSettings();
  return (
    <>
      <PageHead title="Booking link">
        Paste the link to your calendar page (Cal.com, Calendly, Google Calendar appointment pages…). It shows in the site header, the home page hero, the Contact section, the footer, blog posts, the lead popup and llms.txt.
      </PageHead>
      <div className="adm-card adm-narrow">
        <AdminForm action={saveBookingAction}>
          <TextField name="url" label="Booking link" type="url" defaultValue={booking.url} placeholder="https://cal.com/your-name/30min" hint="Must start with https://" />
          <TextField name="label" label="Button text" defaultValue={booking.label} />
          <Check name="enabled" label="Show the booking link on the site" defaultChecked={booking.enabled} hint="The link stays hidden while the address above is empty." />
          <div>
            <SubmitButton>Save</SubmitButton>
          </div>
        </AdminForm>
      </div>
    </>
  );
}
