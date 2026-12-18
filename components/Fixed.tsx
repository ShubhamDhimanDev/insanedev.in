import { COMPARE } from "@/lib/site";
import { Compare } from "./Compare";
import { Section } from "./Section";

/** "What fixed looks like": the before/after slider section. */
export function Fixed() {
  return (
    <Section id="fixed" eyebrow="Before and after" heading={COMPARE.heading} lead={COMPARE.lead}>
      <Compare data={COMPARE} />
    </Section>
  );
}
