import { TESTIMONIAL } from "@/lib/site";
import { Copy } from "./Copy";
import { Container } from "./Section";

export function Testimonial() {
  return (
    <section aria-label="Client testimonial" className="py-10">
      <Container>
        <figure className="tile tile-accent relative flex flex-col gap-6 overflow-hidden !p-8 sm:!p-12">
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
            className="quote-mark pointer-events-none absolute -right-2 -top-4 size-40 opacity-15 sm:size-64"
          >
            <path d="M9.5 7C6.5 7.8 4 10.4 4 14v4h6v-6H7c0-2 1.2-3.2 3.2-3.8zM19.5 7C16.5 7.8 14 10.4 14 14v4h6v-6h-3c0-2 1.2-3.2 3.2-3.8z" />
          </svg>
          <blockquote className="h-card relative !text-[clamp(26px,4vw,48px)] !leading-[1.05]">
            <Copy>{TESTIMONIAL.quote}</Copy>
          </blockquote>
          <figcaption className="relative text-base font-semibold">
            <Copy>{TESTIMONIAL.name}</Copy>, <Copy>{TESTIMONIAL.role}</Copy>
          </figcaption>
        </figure>
      </Container>
    </section>
  );
}
