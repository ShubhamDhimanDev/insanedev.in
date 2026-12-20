"use client";

import { useEffect, useRef, useState } from "react";

/** Copy to the clipboard. Falls back to a hidden textarea where the Clipboard API is unavailable (older browsers, plain http). */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

const Copy = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="9" width="12" height="12" rx="2.5" />
    <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

/**
 * One copy button for the whole site: code blocks in blog posts (icon only) and the
 * admin panel (icon and words). Announces "Copied" to screen readers.
 */
export function CopyButton({
  text,
  label = "Copy",
  doneLabel = "Copied",
  className = "btn btn-sm btn-primary",
  iconOnly = false,
  title,
}: {
  text: string;
  label?: string;
  doneLabel?: string;
  className?: string;
  iconOnly?: boolean;
  title?: string;
}) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function onClick() {
    const ok = await copyText(text);
    setState(ok ? "done" : "failed");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 1800);
  }

  const now = state === "done" ? doneLabel : state === "failed" ? "Press Ctrl+C" : label;
  return (
    <button type="button" className={className} onClick={onClick} title={title ?? label} aria-label={iconOnly ? `${now}${title ? `: ${title}` : ""}` : undefined} data-copied={state === "done" ? "" : undefined}>
      {state === "done" ? <Check /> : <Copy />}
      {iconOnly ? <span className="visually-hidden">{now}</span> : <span>{now}</span>}
      <span className="visually-hidden" role="status" aria-live="polite">
        {state === "done" ? doneLabel : ""}
      </span>
    </button>
  );
}
