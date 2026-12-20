import type { QA } from "@/lib/settings-types";

/** One item per non-empty line. */
export const parseLines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-*•]\s+/, "").trim())
    .filter(Boolean);

/**
 * Q&A text format used by the admin forms:
 *
 *   Q: How long does it take?
 *   A: Usually six to ten weeks.
 *
 *   Q: Next question…
 */
export function parseQa(text: string): QA[] {
  const out: QA[] = [];
  for (const block of text.replace(/\r\n?/g, "\n").split(/\n\s*\n/)) {
    const m = block.trim().match(/^Q:\s*([\s\S]*?)\n\s*A:\s*([\s\S]*)$/i);
    if (m) out.push({ q: m[1].replace(/\s*\n\s*/g, " ").trim(), a: m[2].replace(/\s*\n\s*/g, " ").trim() });
    else if (block.trim()) out.push({ q: block.trim(), a: "" }); // fails validation with a clear message
  }
  return out;
}

export const formatQa = (qa: readonly QA[]) => qa.map((x) => `Q: ${x.q}\nA: ${x.a}`).join("\n\n");
