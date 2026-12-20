import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { Container } from "@/components/Section";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SITE } from "@/lib/site";
import "./blog.css";

/** Plain header and footer for blog pages (the home page's anchors only work on the home page). */
export default function BlogLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b border-line">
        <Container className="flex items-center justify-between gap-6 py-5">
          <Logo className="text-xl" href="/" />
          <nav aria-label="Main" className="flex items-center gap-5 text-base font-medium">
            <Link href="/" className="text-text-2 hover:text-text">
              Home
            </Link>
            <Link href="/blog" className="text-text-2 hover:text-text">
              Blog
            </Link>
            <Link href="/#contact" className="btn btn-primary btn-sm" data-track="cta_click" data-track-where="blog_header">
              Start a project
            </Link>
            <ThemeToggle />
          </nav>
        </Container>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <footer className="border-t border-line">
        <Container className="flex flex-col gap-3 py-10 text-base text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>© {SITE.name}</span>
          <span className="flex flex-wrap gap-x-5 gap-y-1">
            <Link href="/" className="hover:text-text">Home</Link>
            <a href="/blog/rss.xml" className="hover:text-text">RSS</a>
            <a href={SITE.github} rel="noopener" className="hover:text-text">GitHub</a>
            <a href={SITE.linkedin} rel="noopener" className="hover:text-text">LinkedIn</a>
          </span>
        </Container>
      </footer>
    </>
  );
}
