import { HERO, STATS } from "@/lib/site";
import { BookCall } from "./BookCall";
import { Copy } from "./Copy";
import { CountUp } from "./CountUp";
import { Icon } from "./Icon";
import { Container } from "./Section";

/**
 * Hero: a flat page colour and one huge line of type that fills the width.
 * No badge, no backdrop pattern, no card (docs/19).
 */
export function Hero() {
  return (
    <section id="top" aria-labelledby="hero-h" className="relative pb-20 pt-28 sm:pb-28 sm:pt-32 lg:pt-40">
      <Container className="flex flex-col gap-20 lg:gap-28">
        <div className="hero-seq flex flex-col gap-12 lg:gap-16">
          <h1 id="hero-h" className="display-mega">
            {HERO.headlineBefore}
            <span className="hl hl-word">{HERO.headlineHighlight}</span>
            {HERO.headlineAfter}
          </h1>

          <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-20">
            <p className="max-w-2xl text-[20px] leading-relaxed text-text-2 sm:text-[24px]">{HERO.sub}</p>
            <div className="flex flex-col gap-4 lg:max-w-[34rem]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-4">
                <a href="#contact" className="btn btn-primary" data-track="cta_click" data-track-where="hero">
                  {HERO.primaryCta}
                </a>
                <BookCall where="hero" />
                <a href="#problems" className="text-link" data-track="see_work_click" data-track-where="hero">
                  {HERO.secondaryCta}
                  <span aria-hidden="true">›</span>
                </a>
              </div>
              <p className="text-base text-muted">
                <Copy>{HERO.microcopy}</Copy>
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-8 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
          <dl className="flex flex-wrap items-baseline gap-x-12 gap-y-4">
            {STATS.map((s) => (
              <div key={s.label} className="flex items-baseline gap-3">
                <dd className="stat-num text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
                  <CountUp to={s.value} suffix={s.suffix} />
                </dd>
                <dt className="text-sm font-medium text-muted sm:text-base">{s.label}</dt>
              </div>
            ))}
          </dl>
          <a href="#problems" className="scroll-cue group flex items-center gap-3 text-sm font-semibold text-text-2 sm:text-base">
            {HERO.cue}
            <span className="scroll-cue-btn grid size-11 shrink-0 place-items-center rounded-full border-2 border-field">
              <Icon name="arrow" className="size-5 rotate-90" />
            </span>
          </a>
        </div>
      </Container>
    </section>
  );
}
