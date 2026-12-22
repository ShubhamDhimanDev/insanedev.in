import { Suspense, type ReactNode } from "react";
import { logoutAction } from "../actions";
import { AdminShell } from "../_components/AdminShell";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const NAV = [
  {
    // No heading: always visible.
    group: "",
    items: [
      { href: "/admin", label: "Dashboard" },
      { href: "/admin/tasks", label: "Tasks" },
      { href: "/admin/analytics", label: "Analytics" },
    ],
  },
  {
    group: "Content",
    items: [
      { href: "/admin/posts", label: "Blog posts" },
      { href: "/admin/media", label: "Images" },
      { href: "/admin/image-prompts", label: "Image prompts" },
      { href: "/admin/comments", label: "Comments" },
      { href: "/admin/seo", label: "SEO" },
      { href: "/admin/aeo", label: "AEO (AI answers)" },
    ],
  },
  {
    group: "Sales",
    items: [
      { href: "/admin/leads", label: "Leads" },
      { href: "/admin/outreach", label: "Outreach" },
      { href: "/admin/email", label: "Email" },
      { href: "/admin/booking", label: "Booking link" },
      { href: "/admin/popup", label: "Lead popup" },
      { href: "/admin/social", label: "Social media" },
    ],
  },
  {
    group: "Settings",
    items: [
      { href: "/admin/legal", label: "Legal pages" },
      { href: "/admin/smtp", label: "SMTP" },
      { href: "/admin/setup", label: "Database" },
      { href: "/admin/tokens", label: "Claude (MCP)" },
      { href: "/admin/trash", label: "Trash" },
    ],
  },
];

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <AdminShell
      nav={NAV}
      footer={
        <>
          <a href="/" target="_blank" rel="noopener" className="link">
            View site ↗
          </a>
          <form action={logoutAction}>
            <button className="btn btn-outline btn-sm">Log out</button>
          </form>
        </>
      }
    >
      <Suspense fallback={<p className="text-muted">Loading…</p>}>{children}</Suspense>
    </AdminShell>
  );
}
