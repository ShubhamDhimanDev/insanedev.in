import type { CSSProperties } from "react";
import { FACTS } from "@/lib/site";
import { Section } from "./Section";

/**
 * "What's inside every build": the stack as an ingredient label (the
 * transparency pattern of Ritual and Seed). Tool on the left, the job it does
 * for you on the right.
 */
export function Facts() {
  return (
    <Section id="facts" eyebrow="Transparency" heading={FACTS.heading} lead={FACTS.lead}>
      <div className="facts-label mx-auto w-full max-w-4xl">
        <div className="flex items-end justify-between gap-6 border-b-[10px] border-ink pb-3">
          <p className="text-[clamp(34px,5vw,56px)] font-extrabold leading-none tracking-[-0.05em]">{FACTS.panelTitle}</p>
          <p className="text-right text-sm font-semibold leading-tight text-text-2 sm:text-base">{FACTS.serving}</p>
        </div>
        <div className="flex items-center justify-between border-b-4 border-ink py-2 text-sm font-bold uppercase tracking-wider text-text-2">
          <span>Ingredient</span>
          <span>{FACTS.jobHeader}</span>
        </div>
        <ul>
          {FACTS.rows.map((r, i) => (
            <li
              key={r.tool}
              className="facts-row grid gap-1 border-b border-line py-4 sm:grid-cols-[minmax(0,240px)_1fr] sm:gap-8 sm:py-5"
              style={{ "--i": i } as CSSProperties}
            >
              <p className="text-xl font-bold tracking-[-0.02em] sm:text-2xl">{r.tool}</p>
              <p className="text-base text-text-2 sm:text-lg">{r.job}</p>
            </li>
          ))}
        </ul>
        <p className="border-t-[6px] border-ink pt-4 text-sm font-medium text-muted sm:text-base">{FACTS.footnote}</p>
      </div>
    </Section>
  );
}
