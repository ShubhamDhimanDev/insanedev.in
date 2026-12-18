"use client";

import { useRef, useState } from "react";
import { track } from "@/lib/analytics";
import type { COMPARE } from "@/lib/site";
import { Icon } from "./Icon";

type Data = typeof COMPARE;

/** Draggable before/after. The native range input handles pointer, touch and keyboard. */
export function Compare({ data }: { data: Data }) {
  const [pos, setPos] = useState(50);
  const tracked = useRef(false);

  return (
    <div className="flex flex-col gap-6">
      <div
        className="cmp relative h-[340px] w-full select-none overflow-hidden rounded-[26px] border border-line sm:h-[340px]"
        style={{ "--pos": `${pos}%` } as React.CSSProperties}
      >
        <div className="absolute inset-0">
          <AfterMock label={data.after.label} />
        </div>
        <div className="cmp-before absolute inset-0">
          <BeforeMock label={data.before.label} />
        </div>

        <div className="cmp-handle pointer-events-none absolute inset-y-0 z-10" aria-hidden="true">
          <span className="cmp-line" />
          <span className="cmp-knob">
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" />
            </svg>
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={pos}
          aria-label={data.sliderLabel}
          aria-valuetext={pos < 35 ? "Mostly after" : pos > 65 ? "Mostly before" : "Half before, half after"}
          onChange={(e) => {
            setPos(Number(e.target.value));
            if (!tracked.current) {
              tracked.current = true;
              track("compare_drag");
            }
          }}
          className="cmp-range absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>

      <p className="text-center text-sm font-medium text-muted">{data.hint}</p>

      <div className="grid gap-5 md:grid-cols-2">
        <List title={data.before.label} items={data.before.items} bad />
        <List title={data.after.label} items={data.after.items} />
      </div>
    </div>
  );
}

function List({ title, items, bad }: { title: string; items: readonly string[]; bad?: boolean }) {
  return (
    <div className={`tile flex flex-col gap-4 !p-6 ${bad ? "" : "tile-accent"}`}>
      <p className="eyebrow !text-inherit opacity-80">{title}</p>
      <ul className="flex flex-col gap-3 text-base font-medium sm:text-lg">
        {items.map((t) => (
          <li key={t} className="flex items-start gap-3">
            <span
              className={`mt-1 grid size-6 shrink-0 place-items-center rounded-full ${bad ? "bg-surface-2 text-error" : "bg-on-accent text-accent"}`}
              aria-hidden="true"
            >
              {bad ? (
                <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              ) : (
                <Icon name="check" className="size-3.5 [stroke-width:2.6]" />
              )}
            </span>
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Tag({ children, side }: { children: string; side: "l" | "r" }) {
  return (
    <span
      className={`absolute top-4 z-[5] rounded-full px-3 py-1 text-[13px] font-bold uppercase tracking-wider ${side === "l" ? "left-4 bg-ink text-on-ink" : "right-4 bg-accent text-on-accent"}`}
    >
      {children}
    </span>
  );
}

function BeforeMock({ label }: { label: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-surface-2">
      <Tag side="l">{label}</Tag>
      <div className="grid h-full grid-cols-1 gap-4 p-5 pt-16 sm:grid-cols-2 sm:p-8 sm:pt-16">
        <div className="flex flex-col gap-3">
          <p className="w-fit max-w-[85%] rotate-[-1.5deg] rounded-2xl rounded-bl-sm bg-surface px-4 py-2.5 text-[15px] shadow-sm">Can I come Thursday??</p>
          <p className="w-fit max-w-[80%] ml-8 rotate-[1deg] rounded-2xl rounded-br-sm bg-surface px-4 py-2.5 text-[15px] shadow-sm">Hello? Anyone there?</p>
          <p className="flex w-fit items-center gap-2 rounded-full border border-error px-3 py-1.5 text-sm font-semibold text-error">
            <Icon name="phone" className="size-4" /> 3 missed calls
          </p>
        </div>
        <div className="hidden flex-col gap-1.5 rounded-xl border border-line bg-surface p-3 text-[13px] sm:flex">
          {["Mon  ·  10:00  ·  Anita", "Tue  ·  —", "Thu  ·  16:00  ·  Dev", "Thu  ·  16:00  ·  Sam"].map((r, i) => (
            <p
              key={r}
              className={`whitespace-pre rounded px-2 py-1.5 font-mono ${i === 2 || i === 3 ? "border border-warn bg-warn/15 text-text" : "bg-surface-2 text-text-2"}`}
            >
              {r}
            </p>
          ))}
          <p className="mt-1 font-semibold text-warn">Double booked</p>
        </div>
      </div>
    </div>
  );
}

function AfterMock({ label }: { label: string }) {
  const filled = [2, 5, 8, 10, 13, 17, 19, 22, 25];
  return (
    <div className="absolute inset-0 overflow-hidden bg-surface">
      <Tag side="r">{label}</Tag>
      <div className="grid h-full grid-cols-1 gap-4 p-5 pt-16 sm:grid-cols-2 sm:p-8 sm:pt-16">
        <div className="grid grid-cols-7 content-start gap-1.5" aria-hidden="true">
          {Array.from({ length: 28 }, (_, i) => (
            <span key={i} className={`aspect-[4/3] rounded-md ${filled.includes(i) ? "bg-accent" : "bg-surface-2"}`} />
          ))}
        </div>
        <div className="hidden flex-col gap-3 sm:flex">
          {["Anita · Mon 10:00", "Dev · Thu 16:00", "Sam · Fri 11:30"].map((r) => (
            <p key={r} className="flex items-center justify-between rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-[15px] font-medium">
              {r}
              <span className="flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-on-accent">
                <Icon name="check" className="size-3 [stroke-width:3]" /> Confirmed
              </span>
            </p>
          ))}
          <div className="mt-1 flex h-14 items-end gap-1.5" aria-hidden="true">
            {[30, 46, 38, 62, 54, 80, 70].map((h, i) => (
              <span key={i} className="flex-1 rounded-t bg-ink/80" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
