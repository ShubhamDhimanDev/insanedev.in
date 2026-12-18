"use client";

import { useEffect, useRef, useState } from "react";
import type { PROCESS } from "@/lib/site";
import { Copy } from "./Copy";
import { Icon } from "./Icon";
import { ProcessVisual } from "./ProcessVisuals";

/**
 * Apple-style scroll story. On desktop the steps scroll on the left while a
 * sticky panel on the right swaps to the visual for the step in the middle of
 * the screen. On small screens each step carries its own visual.
 */
export function ProcessStory({ steps }: { steps: typeof PROCESS.steps }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-20">
      <ol className="flex flex-col gap-10 lg:gap-0">
        {steps.map((s, i) => (
          <li
            key={s.title}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-i={i}
            data-on={active === i || undefined}
            className="pstep flex flex-col justify-center gap-5 lg:min-h-[70vh]"
          >
            <div className="flex items-center gap-4">
              <span className="pstep-badge grid size-14 place-items-center rounded-full">
                <Icon name={s.icon} className="size-7" />
              </span>
              <span className="text-sm font-bold uppercase tracking-[0.14em] text-muted">
                Step {i + 1} of {steps.length}
              </span>
            </div>
            <h3 className="h-section !text-[clamp(32px,4vw,52px)]">{s.title}</h3>
            <p className="max-w-md text-text-2">
              <Copy>{s.body}</Copy>
            </p>
            <div className="stage mt-2 h-[300px] overflow-hidden rounded-[24px] lg:hidden">
              <ProcessVisual id={s.visual} />
            </div>
          </li>
        ))}
      </ol>

      <div className="relative hidden lg:block">
        <div className="sticky top-28 h-[460px]">
          <div className="stage relative h-full overflow-hidden rounded-[32px]">
            {steps.map((s, i) => (
              <div
                key={s.visual}
                className="pv-layer absolute inset-0"
                data-active={active === i || undefined}
                aria-hidden={active !== i}
              >
                {active === i ? <ProcessVisual id={s.visual} /> : null}
              </div>
            ))}
          </div>
          <div className="mt-5 flex justify-center gap-2" aria-hidden="true">
            {steps.map((s, i) => (
              <span key={s.visual} className="pv-pip" data-on={active === i || undefined} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
