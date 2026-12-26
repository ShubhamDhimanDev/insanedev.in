import { getSettings } from "@/lib/content";
import { CONTACT, SITE } from "@/lib/site";
import { BookCall } from "./BookCall";
import { Copy } from "./Copy";
import { EnquiryForm } from "./EnquiryForm";
import { Section } from "./Section";

/** `projectType` is already ticked in the form (service pages). */
export async function Contact({ projectType }: { projectType?: string } = {}) {
  // The booking link is set in the admin panel (Booking page).
  const { booking } = await getSettings();
  return (
    <Section id="contact" eyebrow="Contact" heading={CONTACT.heading} lead={<Copy>{CONTACT.lead}</Copy>}>
      <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
        <EnquiryForm projectType={projectType} />
        <aside className="self-start text-base sm:text-lg" aria-label="Other ways to reach me">
          {/* Google was using this text as the home page description. It only reads data-nosnippet on div, span and section. */}
          <div className="flex flex-col gap-4" data-nosnippet="">
            <p className="eyebrow">Prefer another way?</p>
            <p>
              Email{" "}
              <a className="link" href={`mailto:${SITE.email}`} data-track="email_click" data-track-where="contact">
                {SITE.email}
              </a>
            </p>
            {booking.enabled && booking.url ? (
              <>
                <p className="text-text-2">Rather talk it through? Pick a time that suits you.</p>
                <p>
                  <BookCall where="contact" className="btn btn-outline w-full whitespace-nowrap px-4 text-base" />
                </p>
              </>
            ) : null}
          </div>
        </aside>
      </div>
    </Section>
  );
}
