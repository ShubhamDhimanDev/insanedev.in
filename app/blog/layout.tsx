import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { LeadPopup } from "@/components/LeadPopup";
import { Nav } from "@/components/Nav";
import "./blog.css";

/** Blog pages share the site's one header and footer (same as the home page). */
export default function BlogLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Nav />
      {/* The header floats over the page (it has no height), so leave room for it. */}
      <main id="main" tabIndex={-1} className="flex-1 pt-28 outline-none sm:pt-32">
        {children}
      </main>
      <Footer />
      <LeadPopup />
    </>
  );
}
