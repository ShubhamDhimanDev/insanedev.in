import { CONTACT, SITE } from "@/lib/site";
import { Copy } from "./Copy";
import { EnquiryForm } from "./EnquiryForm";
import { Section } from "./Section";

export function Contact() {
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
          {SITE.bookingUrl ? (
            <p>
              <a className="link" href={SITE.bookingUrl} rel="noopener" data-track="booking_click">
                Book a 30-minute call ↗
              </a>
            </p>
          ) : null}
        </aside>
      </div>
    </Section>
  );
}
