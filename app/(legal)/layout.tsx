import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import "@/app/blog/blog.css"; // the .prose-post typography

/** Privacy Policy and Terms of Use: the site's header and footer, no enquiry popup. */
export default function LegalLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Nav />
      <main id="main" tabIndex={-1} className="flex-1 pt-28 outline-none sm:pt-32">
        {children}
      </main>
      <Footer />
    </>
  );
}
