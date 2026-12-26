import Link from "next/link";
import { SERVICE_PAGES, WORKING, serviceUrl } from "@/lib/services";
import { FOOTER, NAV, SITE } from "@/lib/site";
import { BookCall } from "./BookCall";
import { CookieSettings } from "./CookieSettings";
import { Logo } from "./Logo";
import { Rich } from "./Rich";
import { Container } from "./Section";

export function Footer({ contactHref = "/#contact" }: { contactHref?: string } = {}) {
  return (
    <div className="band-dark">
      <footer className="border-t-2 border-ink">
        <Container className="flex flex-col gap-14 py-16">
          <div className="flex flex-col gap-6">
            <p className="h-section">
              <Rich>{FOOTER.ctaHeading}</Rich>
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href={contactHref}
                className="btn btn-primary"
                data-track="cta_click"
                data-track-where="footer"
              >
                Get a free project estimate
              </Link>
              <BookCall where="footer" />
            </div>
          </div>

          <div className="flex flex-col gap-8 border-t border-line pt-8 md:flex-row md:items-start md:justify-between">
            <Logo href="/#top" />
            <nav aria-label="Services" className="flex flex-col gap-2 text-base font-medium">
              {[...SERVICE_PAGES.map((s) => ({ href: serviceUrl(s), label: s.name })), { href: WORKING.path, label: WORKING.name }].map((l) => (
                <Link key={l.href} href={l.href} className="text-text-2 hover:text-text">
                  {l.label}
                </Link>
              ))}
            </nav>
            <nav
              aria-label="Footer"
              className="flex flex-wrap gap-x-6 gap-y-2 text-base font-medium md:max-w-md"
            >
              {NAV.map((l) => (
                <a
                  key={l.href}
                  href={`/${l.href}`}
                  className="text-text-2 hover:text-text"
                >
                  {l.label}
                </a>
              ))}
              <Link href="/blog" className="text-text-2 hover:text-text">
                Blog
              </Link>
              <a href="/blog/rss.xml" className="text-text-2 hover:text-text">
                RSS
              </a>
              <a
                href={SITE.github}
                rel="noopener"
                className="text-text-2 hover:text-text"
              >
                GitHub
              </a>
              <a
                href={SITE.linkedin}
                rel="noopener"
                className="text-text-2 hover:text-text"
              >
                LinkedIn
              </a>
              <a
                href={`mailto:${SITE.email}`}
                className="text-text-2 hover:text-text"
              >
                Email
              </a>
            </nav>
          </div>

          <p className="flex flex-wrap gap-x-4 gap-y-1 text-base text-muted">
            <span>
              © {FOOTER.year} {SITE.name}. Built with Next.js.
            </span>
            <Link href="/privacy" className="hover:text-text">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-text">
              Terms
            </Link>
            <CookieSettings />
          </p>
        </Container>
      </footer>
    </div>
  );
}
