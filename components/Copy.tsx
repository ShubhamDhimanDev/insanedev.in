const MARKER = /(\[(?:YOUR INPUT|VERIFY)[^\]]*\])/g;

/**
 * Renders a copy string and makes unfinished markers visible:
 * "[YOUR INPUT: …]" and "[VERIFY: …]". Phase 4 adds a build check that no
 * marker remains in lib/site.ts.
 */
export function Copy({ children }: { children: string }) {
  return (
    <>
      {children.split(MARKER).map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="todo">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}
