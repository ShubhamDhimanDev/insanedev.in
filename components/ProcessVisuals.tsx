import type { CSSProperties } from "react";
import { Icon } from "./Icon";

/**
 * One illustrative visual per process step (shown in the sticky panel on
 * desktop, inline on mobile). Animation is CSS (.pv-*), only under .motion-ok.
 * The words in them are generic prompts, not client quotes.
 */
const d = (i: number, step = 0.5, base = 0.2) => ({ "--d": `${base + i * step}s` }) as CSSProperties;

function Discovery() {
  const qs = ["What problem are you trying to fix?", "Who will use it?", "What does it need to connect to?"];
  return (
    <div className="flex h-full flex-col justify-center gap-3 p-6 sm:p-9">
      {qs.map((q, i) => (
        <p key={q} className="pv-in max-w-[82%] rounded-2xl rounded-bl-md bg-surface px-4 py-3 text-[15px] font-medium shadow-sm sm:text-base" style={d(i, 0.7)}>
          {q}
        </p>
      ))}
      <p className="pv-in flex w-fit items-center gap-1.5 self-end rounded-2xl rounded-br-md bg-accent px-4 py-3 text-on-accent" style={d(3, 0.7)} aria-hidden="true">
        <span className="pv-dot" />
        <span className="pv-dot" style={{ animationDelay: "0.15s" }} />
        <span className="pv-dot" style={{ animationDelay: "0.3s" }} />
      </p>
    </div>
  );
}

function Scope() {
  const rows = ["What’s included", "Timeline", "Price or range"];
  return (
    <div className="flex h-full items-center justify-center p-6 sm:p-9">
      <div className="relative w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-sm">
        <p className="eyebrow mb-4">Scope and estimate</p>
        <ul className="flex flex-col gap-3.5">
          {rows.map((r, i) => (
            <li key={r} className="flex items-center gap-3 text-base font-semibold sm:text-lg">
              <span className="pv-pop grid size-7 place-items-center rounded-full bg-accent text-on-accent" style={d(i, 0.55, 0.4)}>
                <Icon name="check" className="size-4 [stroke-width:3]" />
              </span>
              {r}
              <span className="ml-auto h-2 w-16 rounded-full bg-surface-2" />
            </li>
          ))}
        </ul>
        <p
          className="pv-stamp absolute -right-3 -top-4 rotate-6 rounded-lg border-2 border-ink bg-bg px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider"
          style={d(0, 0, 2.1)}
        >
          Before anything starts
        </p>
      </div>
    </div>
  );
}

function Build() {
  const builds = ["Accounts and roles", "The core flow", "Payments and emails"];
  return (
    <div className="flex h-full flex-col justify-center gap-3.5 p-6 sm:p-9">
      {builds.map((b, i) => (
        <div key={b} className="pv-in rounded-2xl border border-line bg-surface p-4 shadow-sm" style={d(i, 0.6)}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-[15px] font-semibold sm:text-base">
              <span className="mr-2 text-muted">Build {i + 1}</span>
              {b}
            </p>
            <span className="rounded-full bg-ink px-3 py-1 text-xs font-bold text-on-ink">Try it</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2">
            <span className="pv-bar block h-full rounded-full bg-accent" style={d(i, 0.6, 0.5)} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Launch() {
  const items = ["Code", "Database", "Hosting", "Email"];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 p-6 sm:p-9">
      <div className="grid w-full max-w-md grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-5">
        <div className="rounded-2xl border border-line bg-surface p-4 text-center text-sm font-bold sm:text-base">My dev setup</div>
        <Icon name="arrow" className="pv-arrow size-7 text-accent-text" />
        <div className="rounded-2xl border-2 border-ink bg-surface p-4 text-center text-sm font-bold sm:text-base">Your accounts</div>
      </div>
      <ul className="flex flex-wrap justify-center gap-2.5">
        {items.map((it, i) => (
          <li key={it} className="pv-move flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-bold text-on-accent sm:text-base" style={d(i, 0.45, 0.4)}>
            <Icon name="check" className="size-4 [stroke-width:3]" />
            {it}
          </li>
        ))}
      </ul>
      <p className="pv-in text-center text-sm font-semibold text-text-2 sm:text-base" style={d(0, 0, 2.4)}>
        Code and docs handed over. I stay available for fixes.
      </p>
    </div>
  );
}

export function ProcessVisual({ id }: { id: string }) {
  switch (id) {
    case "discovery":
      return <Discovery />;
    case "scope":
      return <Scope />;
    case "build":
      return <Build />;
    case "launch":
      return <Launch />;
    default:
      return null;
  }
}
