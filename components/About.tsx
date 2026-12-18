import type { CSSProperties } from "react";
import { ABOUT, SITE, STATS } from "@/lib/site";
import { Copy } from "./Copy";
import { CountUp } from "./CountUp";
import { Icon } from "./Icon";
import { Section } from "./Section";

/** The statement lights up word by word as the section scrolls in (class .sr-word, see globals.css). */
function Statement({ text }: { text: string }) {
  return (
    <p className="statement">
      {text.split(" ").map((w, i) => (
        <span key={i} className="sr-word" style={{ "--i": i } as CSSProperties}>
          {w}{" "}
        </span>
      ))}
    </p>
  );
}

export function About() {
  return (
    <Section id="about" eyebrow="About" heading={ABOUT.heading}>
      <Statement text={ABOUT.statement} />

      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-6">
          {ABOUT.paragraphs.map((p) => (
            <p key={p.slice(0, 24)} className="max-w-3xl text-text-2">
              <Copy>{p}</Copy>
            </p>
          ))}
          <p className="flex flex-wrap gap-x-6 gap-y-2 text-base font-semibold sm:text-lg">
            <a className="link" href={SITE.github} rel="noopener" data-track="social_click" data-track-label="github">
              GitHub ↗
            </a>
            <a className="link" href={SITE.linkedin} rel="noopener" data-track="social_click" data-track-label="linkedin">
              LinkedIn ↗
            </a>
            <a className="link" href={`mailto:${SITE.email}`} data-track="email_click" data-track-where="about">
              {SITE.email}
            </a>
          </p>
        </div>

        <div className="tile tile-accent glow flex flex-col gap-6 self-start !p-7">
          <div className="flex items-center gap-3">
            <Icon name="globe" className="size-7" />
            <p className="text-lg font-bold tracking-[-0.02em]">{ABOUT.tile.small}</p>
          </div>
          <dl className="grid grid-cols-3 gap-3">
            {STATS.map((s) => (
              <div key={s.label} className="flex flex-col gap-1">
                <dd className="text-[52px] font-bold leading-none tracking-[-0.05em]">
                  <CountUp to={s.value} suffix={s.suffix} />
                </dd>
                <dt className="text-[13px] font-semibold leading-tight opacity-80">{s.label}</dt>
              </div>
            ))}
          </dl>
          <ul className="flex flex-wrap gap-2 border-t border-on-accent/25 pt-5" aria-label="Countries with clients">
            {ABOUT.countries.map((c) => (
              <li key={c} className="country-pill rounded-full border border-on-accent/40 px-3 py-1 text-sm font-bold">
                {c}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}
