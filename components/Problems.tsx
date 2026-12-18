import type { CSSProperties } from "react";
import { CASE_STUDIES, PROBLEMS, WORK } from "@/lib/site";
import { Copy } from "./Copy";
import { Icon } from "./Icon";
import { JourneyCta } from "./JourneyCta";
import { Reveal } from "./Reveal";
import { Scene } from "./Scenes";
import { Section } from "./Section";

type Item = (typeof PROBLEMS.items)[number];

/** The five stages of a journey, in order, with the icon that marks each node. */
function stages(p: Item) {
  const t = PROBLEMS.stageLabels;
  return [
    { label: t[0], text: p.seeing, icon: p.icon },
    { label: t[1], text: p.first, icon: "search" },
    { label: t[2], text: p.doing, icon: "code" },
    { label: t[3], text: p.ship, icon: "rocket" },
    { label: t[4], text: p.changes, icon: "check" },
  ];
}

function Journey({ p, n }: { p: Item; n: number }) {
  const list = stages(p);
  return (
    <Reveal className="journey">
      <article
        id={`journey-${p.id}`}
        aria-labelledby={`journey-${p.id}-h`}
        className="grid gap-10 border-t-2 border-ink py-14 sm:py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20"
      >
        <header className="flex flex-col gap-7 self-start lg:sticky lg:top-28">
          <p className="flex items-center gap-4">
            <span className="journey-num" aria-hidden="true">
              {String(n).padStart(2, "0")}
            </span>
            <span className="eyebrow">
              {PROBLEMS.journeyOf} {n} of {PROBLEMS.items.length}
            </span>
          </p>
          <h3 id={`journey-${p.id}-h`} className="h-section !text-[clamp(30px,3.6vw,50px)]">
            {p.tab}
          </h3>
          <div className="stage h-[230px] overflow-hidden rounded-[28px] sm:h-[300px]">
            <Scene id={p.id} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {p.tags.map((t) => (
              <span key={t} className="chip chip-static !min-h-9 !text-sm">
                {t}
              </span>
            ))}
          </div>
        </header>

        <div className="flex flex-col gap-10">
          <ol className="journey-track relative flex flex-col gap-9 pl-[72px]">
            <span className="journey-rail" aria-hidden="true">
              <span className="journey-fill" />
            </span>
            {list.map((s, i) => {
              const last = i === list.length - 1;
              return (
                <li key={s.label} className="jstage relative" data-end={last || undefined} data-start={i === 0 || undefined} style={{ "--i": i } as CSSProperties}>
                  <span className="jnode absolute -left-[72px] top-0 grid size-12 place-items-center rounded-full">
                    <Icon name={s.icon} className="size-[22px]" />
                  </span>
                  <p className="eyebrow mb-2 pt-3">{s.label}</p>
                  <p className={`max-w-xl text-lg leading-relaxed ${last ? "font-semibold text-text" : "text-text-2"}`}>
                    <Copy>{s.text}</Copy>
                  </p>
                </li>
              );
            })}
          </ol>

          <div className="flex flex-col gap-5 border-t border-line pt-7 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow mr-1">{PROBLEMS.proofLabel}</span>
              {p.proof.map((x) => {
                // A proof item that names a live project links to that project, in a new tab.
                const url = WORK.projects.find((w) => w.name === x)?.url;
                return url ? (
                  <a
                    key={x}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="chip chip-link !min-h-8 !text-sm"
                    data-track="project_click"
                    data-track-label={`${x} (journey)`}
                  >
                    {x}
                    <span aria-hidden="true"> ↗</span>
                    <span className="visually-hidden"> (opens in a new tab)</span>
                  </a>
                ) : CASE_STUDIES.items.some((c) => c.chip === x) ? (
                  // A proof item that matches a case study jumps down to it.
                  <a
                    key={x}
                    href={`#case-${CASE_STUDIES.items.find((c) => c.chip === x)?.id}`}
                    className="chip chip-link !min-h-8 !text-sm"
                    data-track="project_click"
                    data-track-label={`${x} (case study)`}
                  >
                    {x}
                    <span aria-hidden="true"> ↓</span>
                  </a>
                ) : (
                  <span key={x} className="chip chip-static !min-h-8 !text-sm">
                    {x}
                  </span>
                );
              })}
            </div>
            <JourneyCta id={p.id} projectType={p.projectType} label={PROBLEMS.cta} />
          </div>
        </div>
      </article>
    </Reveal>
  );
}

export function Problems() {
  return (
    <Section id="problems" eyebrow="Problems I solve" heading={PROBLEMS.heading} lead={PROBLEMS.lead}>
      <div className="-mt-6">
        {PROBLEMS.items.map((p, i) => (
          <Journey key={p.id} p={p} n={i + 1} />
        ))}
      </div>
    </Section>
  );
}
