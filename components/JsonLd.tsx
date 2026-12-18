import { SITE, SERVICES, STACK } from "@/lib/site";

/** Structured data built only from fixed facts (no placeholder copy). */
export function JsonLd() {
  const person = {
    "@type": "Person",
    "@id": `${SITE.url}/#person`,
    name: SITE.name,
    url: SITE.url,
    jobTitle: "Full-stack developer",
    email: `mailto:${SITE.email}`,
    sameAs: [SITE.github, SITE.linkedin],
    knowsAbout: ["Multi-tenant SaaS", "Web application development", ...STACK.items],
  };
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${SITE.url}/#website`, url: SITE.url, name: `${SITE.name} | ${SITE.brand}`, publisher: { "@id": `${SITE.url}/#person` } },
      person,
      {
        "@type": "ProfessionalService",
        "@id": `${SITE.url}/#service`,
        name: `${SITE.name}, freelance full-stack developer`,
        url: SITE.url,
        provider: { "@id": `${SITE.url}/#person` },
        serviceType: SERVICES.items.map((s) => s.tag),
      },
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
