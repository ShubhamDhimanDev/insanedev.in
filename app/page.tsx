import { About } from "@/components/About";
import { Contact } from "@/components/Contact";
import { Faq } from "@/components/Faq";
import { Facts } from "@/components/Facts";
import { Fixed } from "@/components/Fixed";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { JsonLd } from "@/components/JsonLd";
import { Nav } from "@/components/Nav";
import { Support } from "@/components/Support";
import { PointerGlow } from "@/components/PointerGlow";
import { Problems } from "@/components/Problems";
import { Process } from "@/components/Process";
import { Testimonial } from "@/components/Testimonial";
import { Work } from "@/components/Work";

export default function Home() {
  return (
    <>
      <div className="scroll-progress" aria-hidden="true" />
      <JsonLd />
      <Nav />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <Problems />
        <Fixed />
        <Work />
        <Facts />
        <Testimonial />
        <Process />
        <Support />
        <Faq />
        <About />
        <Contact />
      </main>
      <Footer />
      <PointerGlow />
    </>
  );
}
