import type { Metadata } from "next";
import { About } from "@/components/About";
import { CaseStudies } from "@/components/CaseStudies";
import { Contact } from "@/components/Contact";
import { Faq } from "@/components/Faq";
import { Facts } from "@/components/Facts";
import { Fixed } from "@/components/Fixed";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { JsonLd } from "@/components/JsonLd";
import { LatestPosts } from "@/components/LatestPosts";
import { LeadPopup } from "@/components/LeadPopup";
import { Nav } from "@/components/Nav";
import { PageTransition } from "@/components/PageTransition";
import { Services } from "@/components/Services";
import { Support } from "@/components/Support";
import { PointerGlow } from "@/components/PointerGlow";
import { Problems } from "@/components/Problems";
import { Process } from "@/components/Process";
import { Testimonial } from "@/components/Testimonial";
import { Work } from "@/components/Work";
import { getSettings } from "@/lib/content";
import { siteOpenGraph } from "@/lib/seo";

// Set on the page itself: opengraph-image.tsx sits next to it and would override the layout's image.
export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getSettings();
  return { openGraph: siteOpenGraph(seo) };
}

export default function Home() {
  return (
    <>
      <div className="scroll-progress" aria-hidden="true" />
      <JsonLd />
      <Nav />
      <PageTransition>
        <main id="main" tabIndex={-1} className="outline-none">
          <Hero />
          <Services />
          <div className="band-dark">
            <Problems />
          </div>
          <Fixed />
          <div className="band-dark">
            <Work />
          </div>
          <CaseStudies />
          <div className="band-mist">
            <Facts />
          </div>
          <Testimonial />
          <Process />
          <Support />
          <Faq />
          <LatestPosts />
          <div className="band-mist">
            <About />
          </div>
          <div className="band-dark">
            <Contact />
          </div>
        </main>
      </PageTransition>
      <Footer />
      <PointerGlow />
      <LeadPopup />
    </>
  );
}
