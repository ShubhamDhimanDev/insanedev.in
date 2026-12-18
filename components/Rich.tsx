import type { ReactNode } from "react";

/** Turns *word* into a serif-italic accent: "Problems *already solved*". */
export function Rich({ children }: { children: string }): ReactNode {
  return children.split(/(\*[^*]+\*)/g).map((part, i) =>
    part.startsWith("*") && part.endsWith("*") ? (
      <em key={i} className="serif">
        {part.slice(1, -1)}
      </em>
    ) : (
      part
    ),
  );
}
