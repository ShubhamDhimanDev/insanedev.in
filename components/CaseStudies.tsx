import { CASE_STUDIES, type CaseStudy } from "@/lib/site";
import { Section } from "./Section";

function Card({ c }: { c: CaseStudy }) {
  return (
    <li id={`case-${c.id}`} className="tile flex scroll-mt-28 flex-col gap-6 !p-6 sm:!p-8">
      <div className="flex flex-col gap-2">
        <p className="eyebrow">
          {CASE_STUDIES.fitsLabel}: {c.fits}
        </p>
        <h3 className="h-card">{c.title}</h3>
        <p className="text-base text-muted">
          {c.client} · {CASE_STUDIES.roleLabel}: {c.role}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-text-2">
          <strong className="text-ink">{CASE_STUDIES.problemLabel}.</strong> {c.problem}
        </p>
        <p className="text-text-2">
          <strong className="text-ink">{CASE_STUDIES.didLabel}.</strong> {c.did}
        </p>
      </div>

      {c.stats.length ? (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-5 border-t-2 border-ink pt-5">
          {c.stats.map((s) => (
            <div key={s.label} className="flex flex-col gap-1">
              <dd className="stat-num text-[clamp(26px,3.4vw,38px)] font-bold leading-none tracking-[-0.04em]">{s.value}</dd>
              <dt className="text-sm font-semibold leading-tight text-text-2">{s.label}</dt>
            </div>
          ))}
        </dl>
      ) : null}

      <ul className="mt-auto flex flex-wrap gap-2" aria-label={`Technologies used on ${c.client}`}>
        {c.tags.map((t) => (
          <li key={t} className="chip chip-static !min-h-8 !text-sm">
            {t}
          </li>
        ))}
      </ul>
    </li>
  );
}

/**
 * Engineering case studies: the proof behind the summaries above. Each card
 * tells problem, what I did, and what changed, using only published facts.
 */
export function CaseStudies() {
  return (
    <Section id="case-studies" eyebrow={CASE_STUDIES.eyebrow} heading={CASE_STUDIES.heading} lead={CASE_STUDIES.lead}>
      <ul className="grid gap-5 md:grid-cols-2">
        {CASE_STUDIES.items.map((c) => (
          <Card key={c.id} c={c} />
        ))}
      </ul>
      <div className="flex flex-col gap-6 border-t-2 border-ink pt-8 md:flex-row md:items-center md:justify-between">
        <p className="text-xl font-semibold sm:text-2xl">{CASE_STUDIES.ctaText}</p>
        <a href="#contact" className="btn btn-primary shrink-0" data-track="cta_click" data-track-where="case-studies">
          {CASE_STUDIES.ctaLabel} <span aria-hidden="true">→</span>
        </a>
      </div>
    </Section>
  );
}
