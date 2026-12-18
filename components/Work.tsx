import Image from "next/image";
import { WORK, type Project } from "@/lib/site";
import { Copy } from "./Copy";
import { Icon } from "./Icon";
import { Section } from "./Section";

function Solves({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p className="solves flex items-start gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-base font-semibold leading-snug">
      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent text-on-accent">
        <Icon name="check" className="size-3.5 [stroke-width:3]" />
      </span>
      <span>
        <span className="eyebrow mb-0.5 block">{WORK.solvesLabel}</span>
        {text}
      </span>
    </p>
  );
}

function StatusPill({ status, name }: { status: Project["status"]; name: string }) {
  if (status === "live")
    return (
      <span className="pill pill-live">
        Live<span className="visually-hidden"> site for {name}</span> ↗
      </span>
    );
  if (status === "open-source") return <span className="pill pill-dev">Open source</span>;
  return <span className="pill pill-dev">In development</span>;
}

function Tags({ tags }: { tags: readonly string[] }) {
  if (!tags.length) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {tags.map((t) => (
        <li key={t} className="chip chip-static !min-h-8 !text-sm">
          {t}
        </li>
      ))}
    </ul>
  );
}

function FeaturedCard({ p }: { p: Project }) {
  const body = (
    <>
      {p.image ? (
        <div className="shot relative aspect-[16/10] w-full overflow-hidden rounded-[18px] border border-line bg-surface-2">
          <Image
            src={p.image}
            alt={p.imageAlt ?? ""}
            fill
            sizes="(min-width: 1152px) 560px, (min-width: 768px) 45vw, 100vw"
            className="object-cover object-top"
          />
        </div>
      ) : null}
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="h-card">{p.name}</h3>
          <p className="eyebrow">{p.type}</p>
        </div>
        <StatusPill status={p.status} name={p.name} />
      </div>
      <Solves text={p.solves} />
      <p className="text-text-2">
        <Copy>{p.summary}</Copy>
      </p>
      <Tags tags={p.tags} />
      <p className="text-base text-muted">
        My role: <Copy>{p.role}</Copy>
      </p>
    </>
  );
  return p.url ? (
    <li className="tile tile-hover glow flex flex-col gap-5 !p-5 sm:!p-6">
      <a href={p.url} rel="noopener" className="flex flex-col gap-5 no-underline" data-track="project_click" data-track-label={p.name}>
        {body}
      </a>
    </li>
  ) : (
    <li className="tile flex flex-col gap-5 !p-5 sm:!p-6">{body}</li>
  );
}

function Row({ p }: { p: Project }) {
  return (
    <li className="border-b border-line py-6 first:border-t-2 first:border-t-ink">
      <div className="grid gap-4 md:grid-cols-[240px_1fr_auto] md:items-center md:gap-8">
        <div className="flex flex-col gap-1">
          <h3 className="h-card !text-2xl">
            {p.url ? (
              <a href={p.url} rel="noopener" className="hover:underline" data-track="project_click" data-track-label={p.name}>
                {p.name}
              </a>
            ) : (
              p.name
            )}
          </h3>
          <p className="eyebrow">{p.type}</p>
        </div>
        <div className="flex flex-col gap-3">
          <Solves text={p.solves} />
          <p className="text-base text-text-2 sm:text-lg">
            <Copy>{p.summary}</Copy>
          </p>
          <Tags tags={p.tags} />
        </div>
        <StatusPill status={p.status} name={p.name} />
      </div>
    </li>
  );
}

export function Work() {
  const [first, second, ...rest] = WORK.projects;
  return (
    <Section id="work" eyebrow={WORK.eyebrow} heading={WORK.heading} lead={<Copy>{WORK.lead}</Copy>}>
      <ul className="grid gap-5 md:grid-cols-2">
        <FeaturedCard p={first} />
        <FeaturedCard p={second} />
      </ul>
      <ul>
        {rest.map((p) => (
          <Row key={p.name} p={p} />
        ))}
      </ul>
      <div className="flex flex-col gap-6 border-t-2 border-ink pt-8 md:flex-row md:items-center md:justify-between">
        <p className="text-xl font-semibold sm:text-2xl">{WORK.ctaText}</p>
        <a href="#contact" className="btn btn-primary shrink-0" data-track="cta_click" data-track-where="work">
          {WORK.ctaLabel} <span aria-hidden="true">→</span>
        </a>
      </div>
    </Section>
  );
}
