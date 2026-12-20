import { getSettings } from "@/lib/content";
import { allFaqs } from "@/lib/llms";
import { FAQ } from "@/lib/site";
import { Copy } from "./Copy";
import { Section } from "./Section";

export async function Faq() {
  const items = allFaqs(await getSettings());
  return (
    <Section id="faq" eyebrow="FAQ" heading={FAQ.heading}>
      <div className="max-w-4xl">
        {items.map((item, i) => (
          <details key={item.q} className="faq group border-b border-line first:border-t-2 first:border-t-ink">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-xl font-semibold sm:text-2xl">
              <span>{item.q}</span>
              <span aria-hidden="true" className="faq-icon shrink-0 text-accent-text" data-i={i}>
                +
              </span>
            </summary>
            <p className="max-w-3xl pb-6 text-base text-text-2 sm:text-lg">
              <Copy>{item.a}</Copy>
            </p>
          </details>
        ))}
      </div>
    </Section>
  );
}
