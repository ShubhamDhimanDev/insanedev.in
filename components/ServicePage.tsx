import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getSettings } from "@/lib/content";
import { shareImages } from "@/lib/seo";
import { RISK_SHORT, SERVICE_PAGES, WORKING, serviceUrl, type Service } from "@/lib/services";
import { SITE, WORK, type Project } from "@/lib/site";
import { BookCall } from "./BookCall";
import { Contact } from "./Contact";
import { Footer } from "./Footer";
import { Icon } from "./Icon";
import { Nav } from "./Nav";
import { PageTransition } from "./PageTransition";
import { PointerGlow } from "./PointerGlow";
import { Rich } from "./Rich";
import { Container, Section } from "./Section";
import { Testimonial } from "./Testimonial";

/** Title, description and share tags for a service page or /working-with-me. */
export async function pageMetadata(path: string, { title, description }: { title: string; description: string }): Promise<Metadata> {
  const { seo } = await getSettings();
  const images = shareImages(seo);
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", url: path, siteName: seo.siteName, title, description, locale: "en", images },
    twitter: { card: "summary_large_image", images },
  };
}

/** Structured data: where the page sits, plus the service it sells. */
export function PageJsonLd({ path, name, description, service }: { path: string; name: string; description: string; service?: boolean }) {
  const url = SITE.url + path;
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      ...(service
        ? [
            {
              "@type": "Service",
              "@id": `${url}#service`,
              name,
              serviceType: name,
              description,
              url,
              provider: { "@type": "Person", "@id": `${SITE.url}/#person`, name: SITE.name, url: SITE.url },
            },
          ]
        : []),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
          { "@type": "ListItem", position: 2, name, item: url },
        ],
      },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />;
}

export const findProject = (name: string): Project | undefined => WORK.projects.find((p) => p.name === name);

/** A real screenshot that opens the live site. */
export function Shot({ p, sizes, preload, where }: { p: Project; sizes: string; preload?: boolean; where: string }) {
  if (!p.image || !p.url) return null;
  return (
    <a
      href={p.url}
      target="_blank"
      rel="noopener noreferrer"
      className="shot relative block aspect-[4/3] w-full overflow-hidden rounded-[22px] border border-line bg-surface-2"
      data-track="project_click"
      data-track-label={`${p.name} (${where})`}
    >
      <Image src={p.image} alt={p.imageAlt ?? ""} fill sizes={sizes} preload={preload} className="object-cover object-top" />
      <span className="visually-hidden"> (opens {p.name} in a new tab)</span>
    </a>
  );
}

/** The two ways to get in touch, side by side. */
export function PageCtas({ where }: { where: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <a href="#contact" className="btn btn-primary" data-track="cta_click" data-track-where={where}>
          Get a free estimate
        </a>
        <BookCall where={where} />
      </div>
      <p className="text-base text-muted">I reply within one business day. No commitment.</p>
    </div>
  );
}

function ServiceHero({ s }: { s: Service }) {
  const p = findProject(s.proof.projects[0].name);
  return (
    <section aria-labelledby="page-h" className="pb-20 pt-28 sm:pb-28 sm:pt-36">
      <Container className="grid items-center gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <div className="hero-seq flex flex-col gap-8">
          <p className="eyebrow">{s.name}</p>
          <h1 id="page-h" className="h-section">
            <Rich>{s.headline}</Rich>
          </h1>
          <p className="max-w-xl text-text-2">{s.sub}</p>
          <PageCtas where={`${s.slug}-hero`} />
        </div>
        {p ? (
          <figure className="flex flex-col gap-4">
            <Shot p={p} sizes="(min-width: 1024px) 460px, 100vw" preload where={`${s.slug} hero`} />
            <figcaption className="text-base text-text-2">
              <strong className="text-text">{p.name}</strong>, {s.proof.projects[0].where}. I led the build, and it’s live.
            </figcaption>
          </figure>
        ) : null}
      </Container>
    </section>
  );
}

function Signs({ s }: { s: Service }) {
  return (
    <Section id="signs" eyebrow="The problem" heading={s.signs.heading}>
      <ul className="grid gap-x-16 md:grid-cols-2">
        {s.signs.items.map((t) => (
          <li key={t} className="flex items-start gap-4 border-t border-line py-6 text-lg sm:text-xl">
            <span className="mt-2.5 size-2.5 shrink-0 rounded-full bg-warn" aria-hidden="true" />
            {t}
          </li>
        ))}
        <li className="flex items-center border-t border-line py-6 text-lg font-semibold sm:text-xl">
          <a href="#contact" className="link" data-track="cta_click" data-track-where={`${s.slug}-signs`}>
            Tell me which one is yours
          </a>
        </li>
      </ul>
    </Section>
  );
}

function Proof({ s }: { s: Service }) {
  return (
    <Section id="proof" eyebrow="Live work" heading={s.proof.heading} lead={s.proof.lead}>
      <ul className="flex flex-col gap-16 sm:gap-24">
        {s.proof.projects.map(({ name, where, tries }, i) => {
          const p = findProject(name);
          if (!p) return null;
          return (
            <li key={name} className={`grid gap-8 lg:grid-cols-2 lg:gap-16 ${i ? "items-center" : ""}`}>
              {/* The first project's screenshot is already in the hero, so it is not repeated. */}
              {i ? (
                <div className="lg:order-last">
                  <Shot p={p} sizes="(min-width: 1024px) 540px, 100vw" where={`${s.slug} proof`} />
                </div>
              ) : null}
              <div className={i ? "flex flex-col gap-6" : "contents"}>
                <div className="flex flex-col gap-6">
                  <div className="flex flex-col gap-2">
                    <h3 className="h-card">{p.name}</h3>
                    <p className="text-base text-muted">
                      {where} · My role: {p.role.toLowerCase()}
                    </p>
                  </div>
                  <p className="text-lg text-text-2">{p.solves}</p>
                  <p>
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline"
                      data-track="project_click"
                      data-track-label={`${p.name} (${s.slug} button)`}
                    >
                      Open {p.name} <span aria-hidden="true">↗</span>
                      <span className="visually-hidden"> (opens in a new tab)</span>
                    </a>
                  </p>
                </div>
                <div className="flex flex-col gap-3">
                  <p className="text-base font-semibold">What to try</p>
                  <ol className="flex flex-col gap-3">
                    {tries.map((t, n) => (
                      <li key={t} className="flex items-start gap-4 text-base text-text-2 sm:text-lg">
                        <span className="icon-chip grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold" aria-hidden="true">
                          {n + 1}
                        </span>
                        <span className="pt-0.5">{t}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function Gets({ s }: { s: Service }) {
  return (
    <Section id="what-you-get" eyebrow="The work" heading={s.gets.heading}>
      <dl className="flex flex-col">
        {s.gets.items.map((g) => (
          <div key={g.title} className="grid gap-2 border-t border-line py-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12">
            <dt className="text-xl font-bold tracking-[-0.02em] sm:text-2xl">{g.title}</dt>
            <dd className="text-base text-text-2 sm:text-lg">{g.body}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

function Risk() {
  return (
    <Section id="risk" eyebrow={RISK_SHORT.eyebrow} heading={RISK_SHORT.heading} lead={RISK_SHORT.lead}>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {RISK_SHORT.items.map((r) => (
          <li key={r.title} className="tile flex flex-col gap-4 !p-6 sm:!p-8">
            <Icon name={r.icon} className="size-8 text-accent-text" />
            <h3 className="h-card !text-2xl">{r.title}</h3>
            <p className="text-base text-text-2 sm:text-lg">{r.body}</p>
          </li>
        ))}
      </ul>
      <p>
        <Link href={WORKING.path} className="text-link">
          {RISK_SHORT.cta}
          <span aria-hidden="true">›</span>
        </Link>
      </p>
    </Section>
  );
}

/** Reasons not to hire me: a plain list, shared with /working-with-me. */
export function NotFit({ eyebrow, heading, items }: { eyebrow: string; heading: string; items: readonly string[] }) {
  return (
    <Section id="not-a-fit" eyebrow={eyebrow} heading={heading}>
      <ul className="flex max-w-4xl flex-col">
        {items.map((t) => (
          <li key={t} className="border-t border-line py-6 text-lg text-text-2 sm:text-xl">
            {t}
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Questions({ s }: { s: Service }) {
  const others = SERVICE_PAGES.filter((x) => x.slug !== s.slug);
  return (
    <Section id="faq" eyebrow="Questions" heading="Before *you ask*">
      <div className="max-w-4xl">
        {s.faqs.map((f, i) => (
          <details key={f.q} className="faq group border-b border-line first:border-t-2 first:border-t-ink">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-xl font-semibold sm:text-2xl">
              <span>{f.q}</span>
              <span aria-hidden="true" className="faq-icon shrink-0 text-accent-text" data-i={i}>
                +
              </span>
            </summary>
            <p className="max-w-3xl pb-6 text-base text-text-2 sm:text-lg">{f.a}</p>
          </details>
        ))}
      </div>
      <p className="text-base text-text-2 sm:text-lg">
        Looking for something else?{" "}
        {others.map((o, i) => (
          <span key={o.slug}>
            {i ? " or " : "See "}
            <Link href={serviceUrl(o)} className="link">
              {o.name}
            </Link>
          </span>
        ))}
        .
      </p>
    </Section>
  );
}

/** One service page. The words live in lib/services.ts; the order of sections is explained in docs/33-service-pages.md. */
export function ServicePage({ s }: { s: Service }) {
  return (
    <>
      <PageJsonLd path={serviceUrl(s)} name={s.name} description={s.seo.description} service />
      <Nav contactHref="#contact" />
      <PageTransition>
        <main id="main" tabIndex={-1} className="outline-none">
          <ServiceHero s={s} />
          <div className="band-mist">
            <Signs s={s} />
          </div>
          <div className="band-dark">
            <Proof s={s} />
          </div>
          {s.proof.projects.some((p) => p.name === "Il Mondo") ? (
            <div className="pt-24 sm:pt-36">
              <Testimonial />
            </div>
          ) : null}
          <Gets s={s} />
          <div className="band-mist">
            <Risk />
          </div>
          <NotFit eyebrow="Honestly" heading="When you *don’t need me*" items={s.notFit} />
          <Questions s={s} />
          <div className="band-dark">
            <Contact projectType={s.projectType} />
          </div>
        </main>
      </PageTransition>
      <Footer contactHref="#contact" />
      <PointerGlow />
    </>
  );
}
