import { getSettings } from "@/lib/content";
import { CONTACT, SITE } from "@/lib/site";
import { Copy } from "./Copy";
import { EnquiryForm } from "./EnquiryForm";
import { Section } from "./Section";

export async function Contact() {
  // The booking link is set in the admin panel (Booking page).
  const { booking } = await getSettings();
  return (
    <Section id="contact" eyebrow="Contact" heading={CONTACT.heading} lead={<Copy>{CONTACT.lead}</Copy>}>
      <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
        <EnquiryForm />
        <aside className="flex flex-col gap-4 self-start text-base sm:text-lg" aria-label="Other ways to reach me">
          <p className="eyebrow">Prefer another way?</p>
          <p>
            Email{" "}
            <a className="link" href={`mailto:${SITE.email}`} data-track="email_click" data-track-where="contact">
              {SITE.email}
            </a>
          </p>
          {booking.enabled && booking.url ? (
            <p>
              <a className="link" href={booking.url} rel="noopener" data-track="booking_click">
                {booking.label} ↗
              </a>
            </p>
          ) : null}
        </aside>
      </div>
    </Section>
  );
}
