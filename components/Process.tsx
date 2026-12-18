import { PROCESS } from "@/lib/site";
import { ProcessStory } from "./ProcessStory";
import { Section } from "./Section";

export function Process() {
  return (
    <Section id="process" eyebrow="Process" heading={PROCESS.heading} lead={PROCESS.lead}>
      <ProcessStory steps={PROCESS.steps} />
    </Section>
  );
}
