import { NAV } from "@/lib/site";
import { Logo } from "./Logo";
import { NavBar } from "./MobileMenu";
import { Container } from "./Section";

/**
 * Floating header: one glass bar, inset from the edges of the page. The
 * header itself has no height, so content scrolls under the glass.
 */
export function Nav() {
  const cta = { href: "#contact", label: "Start a project" };
  const links = [...NAV, { href: "/blog", label: "Blog" }];
  return (
    <header className="nav-float sticky top-3 z-40 h-0 sm:top-4">
      <Container className="relative">
        <NavBar links={links} cta={cta} logo={<Logo className="text-xl" />} />
      </Container>
    </header>
  );
}
