import Link from "next/link";
import type { ReactNode } from "react";
import { BookCall } from "@/components/BookCall";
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
        <Container className="flex items-center justify-between gap-3 py-5 sm:gap-6">
          <Logo className="text-xl" href="/" />
          <nav aria-label="Main" className="flex items-center gap-2 sm:gap-5 text-base font-medium">
            <Link href="/" className="hidden text-text-2 hover:text-text sm:inline">
              Home
            </Link>
            <Link href="/blog" className="hidden text-text-2 hover:text-text sm:inline">
              Blog
            </Link>
            <BookCall where="blog_header" className="btn btn-outline btn-sm hidden md:inline-flex" />
            <Link href="/#contact" className="btn btn-primary btn-sm whitespace-nowrap !px-3 sm:!px-5" data-track="cta_click" data-track-where="blog_header">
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
