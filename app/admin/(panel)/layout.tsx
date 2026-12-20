import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { logoutAction } from "../actions";
import { Logo } from "@/components/Logo";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const NAV = [
  { group: "Overview", items: [{ href: "/admin", label: "Dashboard" }] },
  {
    group: "Content",
    items: [
      { href: "/admin/posts", label: "Blog posts" },
      { href: "/admin/media", label: "Images" },
      { href: "/admin/seo", label: "SEO" },
      { href: "/admin/aeo", label: "AEO (AI answers)" },
    ],
  },
  {
    group: "Sales",
    items: [
      { href: "/admin/leads", label: "Leads" },
      { href: "/admin/email", label: "Email" },
      { href: "/admin/booking", label: "Booking link" },
    ],
  },
  {
    group: "Settings",
    items: [
      { href: "/admin/smtp", label: "SMTP" },
      { href: "/admin/setup", label: "Database" },
      { href: "/admin/tokens", label: "Claude (MCP)" },
    ],
  },
];

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <div className="adm-shell">
      <aside className="adm-side">
        <Logo className="text-lg" href="/admin" />
        <nav className="adm-nav" aria-label="Admin">
          {NAV.map((g) => (
            <div key={g.group} className="contents">
              <p className="adm-nav-group">{g.group}</p>
              {g.items.map((i) => (
                <Link key={i.href} href={i.href}>
                  {i.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2 text-sm">
          <a href="/" target="_blank" rel="noopener" className="link">
            View site ↗
          </a>
          <form action={logoutAction}>
            <button className="btn btn-outline btn-sm">Log out</button>
          </form>
        </div>
      </aside>
      <main className="adm-main" id="main">
        <div className="adm-wrap">
          <Suspense fallback={<p className="text-muted">Loading…</p>}>{children}</Suspense>
        </div>
      </main>
    </div>
  );
}
