"use client";

import { track } from "@/lib/analytics";
import { Icon } from "./Icon";

/** "Tell me about this problem": ticks the matching project type in the enquiry form, then jumps to it. */
export function JourneyCta({ id, projectType, label }: { id: string; projectType: string; label: string }) {
  return (
    <a
      href="#contact"
      className="btn btn-primary shrink-0"
      data-track="cta_click"
      data-track-where={`journey-${id}`}
      onClick={() => {
        track("problem_pick", { problem: id, from: "journey" });
        document.querySelectorAll<HTMLInputElement>('input[name="type"]').forEach((b) => {
          if (b.value === projectType) b.checked = true;
        });
      }}
    >
      {label} <Icon name="arrow" className="size-5" />
    </a>
  );
}
