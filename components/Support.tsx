import { SUPPORT } from "@/lib/site";
import { Section } from "./Section";
import { SupportSystem } from "./SupportSystem";

export function Support() {
  return (
    <Section id="support" eyebrow={SUPPORT.eyebrow} heading={SUPPORT.heading} lead={SUPPORT.lead}>
      <SupportSystem data={SUPPORT} />
    </Section>
  );
}
