"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/Logo";

/** A group with an empty name has no heading and is always open. */
export type NavGroup = { group: string; items: { href: string; label: string }[] };

/**
 * The admin frame. Desktop: a fixed sidebar. Phones: a top bar with a menu button that opens the same
 * sidebar as a drawer (closes on navigation, on Escape and when you tap outside it).
 */
export function AdminShell({ nav, footer, children }: { nav: NavGroup[]; footer: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  // Groups you opened or closed by hand. The others show only the group of the current page.
  const [groups, setGroups] = useState<Record<string, boolean>>({});
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.classList.add("adm-lock");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("adm-lock");
    };
  }, [open]);

  return (
    <div className="adm-shell" data-open={open}>
      <header className="adm-topbar">
        <Logo className="text-lg" href="/admin" />
        <button type="button" className="adm-burger" aria-expanded={open} aria-controls="adm-side" onClick={() => setOpen((o) => !o)}>
          <span className="adm-burger-icon" aria-hidden="true" />
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        </button>
      </header>

      <aside className="adm-side" id="adm-side">
        <Logo className="adm-side-logo text-lg" href="/admin" />
        <nav className="adm-nav" aria-label="Admin" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
          {nav.map((g, n) => {
            const current = g.items.some((i) => isActive(i.href));
            const expanded = !g.group || (groups[g.group] ?? current);
            return (
              <div key={g.group} className="adm-nav-section">
                {g.group ? (
                  <button
                    type="button"
                    className="adm-nav-group"
                    data-current={current}
                    aria-expanded={expanded}
                    aria-controls={`adm-nav-${n}`}
                    onClick={() => setGroups((s) => ({ ...s, [g.group]: !expanded }))}
                  >
                    {g.group}
                  </button>
                ) : null}
                <div id={`adm-nav-${n}`} className="adm-nav-items" hidden={!expanded}>
                  {g.items.map((i) => (
                    <Link key={i.href} href={i.href} aria-current={isActive(i.href) ? "page" : undefined}>
                      {i.label}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>
        <div className="adm-side-foot">{footer}</div>
      </aside>
      <button type="button" className="adm-backdrop" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} />

      <main className="adm-main" id="main">
        <div className="adm-wrap">{children}</div>
      </main>
    </div>
  );
}
