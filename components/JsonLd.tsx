import { getSettings } from "@/lib/content";
import { allFaqs } from "@/lib/llms";
import { SITE, SERVICES, STACK } from "@/lib/site";

/** Structured data built only from fixed facts (no placeholder copy). */
export async function JsonLd() {
  const settings = await getSettings();
  const faqs = allFaqs(settings);
  const person = {
    "@type": "Person",
    "@id": `${SITE.url}/#person`,
    name: SITE.name,
    url: SITE.url,
    jobTitle: "Full-stack developer",
    description: [settings.aeo.summary, ...settings.aeo.facts].filter(Boolean).join(" ") || undefined,
    email: `mailto:${SITE.email}`,
    sameAs: [SITE.github, SITE.linkedin],
    knowsAbout: ["Multi-tenant SaaS", "Web application development", ...STACK.items],
  };
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${SITE.url}/#website`, url: SITE.url, name: settings.seo.siteName, alternateName: ["InsAneDev", "insanedev.in", SITE.name], description: settings.seo.homeDescription, publisher: { "@id": `${SITE.url}/#person` } },
      person,
      {
        "@type": "ProfessionalService",
        "@id": `${SITE.url}/#service`,
        name: `${SITE.name}, freelance full-stack developer`,
        url: SITE.url,
        provider: { "@id": `${SITE.url}/#person` },
        serviceType: SERVICES.items.map((s) => s.service),
      },
      // Matches the questions shown in the FAQ section below.
      ...(faqs.length
        ? [
            {
              "@type": "FAQPage",
              "@id": `${SITE.url}/#faq`,
              mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
          ]
        : []),
    ],
  };
  return (
    <script
      type="application/ld+json"
      // "<" is escaped so the payload can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }}
    />
  );
}
