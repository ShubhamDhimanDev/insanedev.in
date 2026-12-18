import { NAV, SITE } from "@/lib/site";
import { MobileMenu } from "./MobileMenu";
import { ThemeToggle } from "./ThemeToggle";
import { Container } from "./Section";

export function Logo() {
  return (
    <a href="#top" className="text-2xl font-extrabold tracking-[-0.04em]" aria-label={`${SITE.brand}, home`}>
      {SITE.brand}
      <span className="logo-dot">.</span>
    </a>
  );
}

export function Nav() {
  const cta = { href: "#contact", label: "Start a project" };
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur">
      <Container className="relative flex h-[72px] items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {NAV.map((l) => (
            <a key={l.href} href={l.href} className="text-base font-medium text-muted hover:text-text">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <a href={cta.href} className="btn btn-primary btn-sm hidden md:inline-flex" data-track="cta_click" data-track-where="nav">
            {cta.label}
          </a>
          <MobileMenu links={NAV} cta={cta} />
        </div>
      </Container>
    </header>
  );
}
