import { getSettings } from "@/lib/content";
import { NAV } from "@/lib/site";
import { Logo } from "./Logo";
import { NavBar } from "./MobileMenu";
import { Container } from "./Section";

/**
 * The one header for every public page (home, blog, 404). Floating header: one glass bar, inset from the edges of the page. The
 * header itself has no height, so content scrolls under the glass.
 */
export async function Nav() {
  const { booking } = await getSettings();
  const book = booking.enabled && booking.url ? { href: booking.url, label: "Book a call" } : undefined;
  // "/#section" works from any page: on the home page it just scrolls, elsewhere it goes home first.
  const cta = { href: "/#contact", label: "Start a project" };
  const links = [...NAV.map((l) => ({ href: `/${l.href}`, label: l.label })), { href: "/blog", label: "Blog" }];
  return (
    <header className="nav-float sticky top-3 z-40 h-0 sm:top-4">
      <Container className="relative">
        <NavBar links={links} cta={cta} book={book} logo={<Logo className="text-xl" href="/#top" />} />
      </Container>
    </header>
  );
}
