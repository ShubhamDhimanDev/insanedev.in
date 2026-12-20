import Link from "next/link";
import { getPublishedPosts } from "@/lib/content";
import { FOOTER, NAV, SITE } from "@/lib/site";
import { Logo } from "./Logo";
import { Rich } from "./Rich";
import { Container } from "./Section";

export async function Footer() {
  const hasPosts = (await getPublishedPosts()).length > 0;
  return (
    <footer className="border-t-2 border-ink">
      <Container className="flex flex-col gap-14 py-16">
        <div className="flex flex-col gap-6">
          <p className="h-section">
            <Rich>{FOOTER.ctaHeading}</Rich>
          </p>
          <div>
            <a href="#contact" className="btn btn-primary" data-track="cta_click" data-track-where="footer">
              Get a free project estimate
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-8 border-t border-line pt-8 md:flex-row md:items-start md:justify-between">
          <Logo />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-base font-medium">
            {NAV.map((l) => (
              <a key={l.href} href={l.href} className="text-text-2 hover:text-text">
                {l.label}
              </a>
            ))}
            {hasPosts ? (
              <Link href="/blog" className="text-text-2 hover:text-text">
                Blog
              </Link>
            ) : null}
            <a href={SITE.github} rel="noopener" className="text-text-2 hover:text-text">
              GitHub
            </a>
            <a href={SITE.linkedin} rel="noopener" className="text-text-2 hover:text-text">
              LinkedIn
            </a>
            <a href={`mailto:${SITE.email}`} className="text-text-2 hover:text-text">
              Email
            </a>
          </nav>
        </div>

        <p className="flex flex-wrap gap-x-4 gap-y-1 text-base text-muted">
          <span>
            © {FOOTER.year} {SITE.name}. Built with Next.js.
          </span>
        </p>
      </Container>
    </footer>
  );
}
