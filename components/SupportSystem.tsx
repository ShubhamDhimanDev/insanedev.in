"use client";

import { useState } from "react";
import { track } from "@/lib/analytics";
import type { SUPPORT } from "@/lib/site";
import { Icon } from "./Icon";

type Data = typeof SUPPORT;

/**
 * Support and maintenance as a system: the loop that keeps a live product
 * healthy, then three ways to continue after launch. No prices or promised
 * response times here; those are agreed in writing (see the note).
 */
export function SupportSystem({ data }: { data: Data }) {
  const [pick, setPick] = useState(1);
  const plan = data.plans[pick];

  const ask = () => {
    const goal = document.querySelector<HTMLTextAreaElement>("#f-goal");
    const line = `After launch: ${plan.name.toLowerCase()}.`;
    if (goal && !goal.value.includes("After launch:")) goal.value = goal.value ? `${goal.value}\n\n${line}` : line;
    track("support_pick", { plan: plan.id });
  };

  return (
    <div className="flex flex-col gap-16">
      {/* The loop */}
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-20">
        <div className="relative mx-auto aspect-square w-full max-w-[340px]" role="img" aria-label={data.cycleLabel}>
          <svg viewBox="0 0 320 320" className="absolute inset-0 size-full" aria-hidden="true">
            <circle className="cycle-ring" cx="160" cy="160" r="110" />
            <g className="cycle-orbit">
              <circle className="cycle-dot" cx="160" cy="50" r="9" />
            </g>
          </svg>
          {data.cycle.map((c, i) => {
            const pos = [
              "left-1/2 top-[15.6%]",
              "left-[84.4%] top-1/2",
              "left-1/2 top-[84.4%]",
              "left-[15.6%] top-1/2",
            ][i];
            return (
              <span
                key={c.title}
                className={`icon-chip absolute grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl border-2 border-line ${pos}`}
                aria-hidden="true"
              >
                <Icon name={c.icon} className="size-7" />
              </span>
            );
          })}
          <p className="absolute inset-0 grid place-items-center text-center" aria-hidden="true">
            <span className="serif text-[22px] leading-none">on repeat</span>
          </p>
        </div>

        <div>
          <p className="eyebrow mb-6">{data.cycleLabel}</p>
          <ol className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {data.cycle.map((c, i) => (
              <li key={c.title} className="cycle-step flex gap-4">
                <span className="journey-num !text-[40px]" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <h3 className="h-card !text-2xl">{c.title}</h3>
                  <p className="mt-1 text-base text-text-2">{c.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Three ways to continue */}
      <div className="flex flex-col gap-6">
        <p className="eyebrow" id="support-plans">
          {data.plansLabel}
        </p>
        <div role="radiogroup" aria-labelledby="support-plans" className="grid gap-4 md:grid-cols-3">
          {data.plans.map((p, i) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={pick === i}
              onClick={() => setPick(i)}
              className="plan-card"
            >
              <span className="icon-chip mb-2 grid size-12 place-items-center rounded-2xl">
                <Icon name={p.icon} className="size-6" />
              </span>
              <span className="h-card !text-2xl">{p.name}</span>
              <span className="text-base text-text-2">{p.line}</span>
            </button>
          ))}
        </div>

        <div className="tile grid gap-8 !p-6 sm:!p-9 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div key={plan.id} className="flex flex-col gap-5">
            <p className="eyebrow">{data.coversLabel}</p>
            <ul className="plan-covers grid gap-3 sm:grid-cols-2">
              {plan.covers.map((t, i) => (
                <li key={t} className="flex items-start gap-3 text-base font-medium" style={{ "--i": i } as React.CSSProperties}>
                  <span className="icon-chip mt-0.5 grid size-7 shrink-0 place-items-center rounded-full">
                    <Icon name="check" className="size-4" />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
            <p className="text-base text-muted">{plan.fit}</p>
          </div>
          <div className="flex flex-col gap-4 lg:items-end">
            <a href="#contact" onClick={ask} className="btn btn-primary" data-track="support_click" data-track-label={plan.id}>
              {data.cta} <Icon name="arrow" className="size-5" />
            </a>
          </div>
        </div>
        <p className="text-sm font-medium text-muted">{data.note}</p>
      </div>
    </div>
  );
}
