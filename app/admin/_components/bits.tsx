import type { ReactNode } from "react";

export function PageHead({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="adm-head">
      <div>
        <h1>{title}</h1>
        {children ? <p>{children}</p> : null}
      </div>
      {actions ? <div className="adm-actions">{actions}</div> : null}
    </header>
  );
}

export const Badge = ({ kind, children }: { kind?: string; children: ReactNode }) => (
  <span className={`adm-badge ${kind ? `adm-badge-${kind}` : ""}`}>{children}</span>
);

/** Deterministic UTC date and time, e.g. "20 Dec 2026, 14:05". */
export const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
export const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Previous / next and page numbers (with gaps) for a `?page=` list. `href(n)` builds the link for page n. */
export function Pager({ page, pages, total, perPage, href, prev = "← Newer", next = "Older →" }: { page: number; pages: number; total: number; perPage: number; href: (n: number) => string; prev?: string; next?: string }) {
  if (total === 0) return null;
  const from = (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);
  const shown = new Set([1, pages, page - 1, page, page + 1]);
  const nums = [...shown].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return (
    <div className="adm-pager">
      <span>
        {from}–{to} of {total}
      </span>
      {pages > 1 ? (
        <nav aria-label="Pages">
          {page > 1 ? <a href={href(page - 1)}>{prev}</a> : <span aria-disabled="true">{prev}</span>}
          {nums.map((n, i) => (
            <span key={n} className="contents">
              {i > 0 && n - nums[i - 1] > 1 ? <span aria-hidden="true" className="px-1 self-center">…</span> : null}
              {n === page ? (
                <span aria-current="page">{n}</span>
              ) : (
                <a href={href(n)} aria-label={`Page ${n}`}>
                  {n}
                </a>
              )}
            </span>
          ))}
          {page < pages ? <a href={href(page + 1)}>{next}</a> : <span aria-disabled="true">{next}</span>}
        </nav>
      ) : null}
    </div>
  );
}
