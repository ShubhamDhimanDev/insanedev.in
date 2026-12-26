import type { CSSProperties } from "react";
import { CASE_STUDIES, WORK, type Project } from "@/lib/site";
import { SERVICE_PAGES, WORKING, serviceUrl } from "@/lib/services";
import Link from "next/link";
import { Contact } from "./Contact";
import { Footer } from "./Footer";
import { Icon } from "./Icon";
import { Nav } from "./Nav";
import { PageTransition } from "./PageTransition";
import { PointerGlow } from "./PointerGlow";
import { Rich } from "./Rich";
import { Container, Section } from "./Section";
import { PageCtas, PageJsonLd, Shot } from "./ServicePage";
import { Testimonial } from "./Testimonial";

function DayToDay() {
  const d = WORKING.day;
  return (
    <Section id="day-to-day" eyebrow={d.eyebrow} heading={d.heading}>
      <dl className="flex flex-col">
        {d.items.map((x) => (
          <div key={x.title} className="grid gap-2 border-t border-line py-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12">
            <dt className="text-xl font-bold tracking-[-0.02em] sm:text-2xl">{x.title}</dt>
            <dd className="text-base text-text-2 sm:text-lg">{x.body}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

function Stages() {
  const s = WORKING.stages;
  return (
    <Section id="steps" eyebrow={s.eyebrow} heading={s.heading}>
      {/* The same road as the home page journeys: the line draws itself, stage by stage. */}
      <ol className="journey-track relative flex max-w-4xl flex-col gap-10 pl-[72px]">
        <span className="journey-rail" aria-hidden="true">
          <span className="journey-fill" />
        </span>
        {s.items.map((x, i) => (
          <li key={x.title} className="jstage relative" data-end={i === s.items.length - 1 || undefined} style={{ "--i": i } as CSSProperties}>
            <span className="jnode absolute -left-[72px] top-0 grid size-12 place-items-center rounded-full">
              <Icon name={x.icon} className="size-[22px]" />
            </span>
            <div className="flex flex-col gap-2 pt-2">
              <h3 className="flex flex-wrap items-center gap-3 text-xl font-bold tracking-[-0.02em] sm:text-2xl">
                {x.title}
                {"tag" in x ? <span className="pill pill-live">{x.tag}</span> : null}
              </h3>
              <p className="text-base text-text-2 sm:text-lg">{x.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function Proof() {
  const c = CASE_STUDIES.items.find((x) => x.id === "ceu-locker")!;
  const projects: readonly Project[] = WORK.projects;
  const live = projects.filter((p) => p.image && p.url);
  return (
    <Section id="proof" eyebrow={WORKING.proof.eyebrow} heading={WORKING.proof.heading}>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <div className="flex flex-col gap-5">
          <p className="text-text-2">{c.problem}</p>
          <p className="text-text-2">{c.did}</p>
          <p className="text-base text-muted">
            {c.client} · My role: {c.role.toLowerCase()}
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-8 self-start border-t-2 border-ink pt-8">
          {c.stats.map((s) => (
            <div key={s.label} className="flex flex-col gap-1">
              <dd className="stat-num text-[clamp(34px,4.4vw,56px)] font-bold leading-none tracking-[-0.04em]">{s.value}</dd>
              <dt className="text-base font-semibold leading-tight text-text-2">{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex flex-col gap-6 border-t border-line pt-12">
        <div className="flex flex-col gap-2">
          <h3 className="h-card">{WORKING.proof.more}</h3>
          <p className="text-text-2">{WORKING.proof.moreLead}</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-3">
          {live.map((p) => (
            <li key={p.name} className="flex flex-col gap-3">
              <Shot p={p} sizes="(min-width: 1024px) 350px, 50vw" where="working-with-me" />
              <p className="text-base font-semibold leading-tight">{p.name}</p>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

/** /working-with-me: how a project runs, and what the client has at each step. Good to link in a pitch. */
export function WorkingWithMe() {
  return (
    <>
      <PageJsonLd path={WORKING.path} name={WORKING.name} description={WORKING.seo.description} />
      <Nav contactHref="#contact" />
      <PageTransition>
        <main id="main" tabIndex={-1} className="outline-none">
          <section aria-labelledby="page-h" className="pb-20 pt-28 sm:pb-28 sm:pt-36">
            <Container className="hero-seq flex flex-col gap-8">
              <p className="eyebrow">{WORKING.name}</p>
              <h1 id="page-h" className="display-mega max-w-5xl">
                <Rich>{WORKING.headline}</Rich>
              </h1>
              <p className="max-w-2xl text-text-2">{WORKING.sub}</p>
              <PageCtas where="working-hero" />
            </Container>
          </section>
          <div className="band-dark">
            <Stages />
          </div>
          <DayToDay />
          <div className="band-mist">
            <Proof />
          </div>
          <div className="pt-24 sm:pt-36">
            <Testimonial />
          </div>
          <Container className="pb-24 pt-10 sm:pb-36">
            <p className="text-base text-text-2 sm:text-lg">
              Know what you need?{" "}
              {SERVICE_PAGES.map((s, i) => (
                <span key={s.slug}>
                  {i ? (i === SERVICE_PAGES.length - 1 ? " or " : ", ") : "See "}
                  <Link href={serviceUrl(s)} className="link">
                    {s.name}
                  </Link>
                </span>
              ))}
              .
            </p>
          </Container>
          <div className="band-dark">
            <Contact />
          </div>
        </main>
      </PageTransition>
      <Footer contactHref="#contact" />
      <PointerGlow />
    </>
  );
}
