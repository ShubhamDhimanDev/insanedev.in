import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../blog/blog.css"; // post typography, for the editor preview
import "./admin.css";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export const metadata: Metadata = {
  title: { absolute: "Admin" },
  robots: { index: false, follow: false },
};

// Everything under /admin reads the session cookie, so it renders at request time.
export default function AdminRoot({ children }: { children: ReactNode }) {
  return children;
}
