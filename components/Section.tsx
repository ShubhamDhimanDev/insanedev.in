import type { ReactNode } from "react";
import { Reveal } from "./Reveal";
import { Rich } from "./Rich";

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-6 ${className}`}>{children}</div>;
}

type SectionProps = {
  id: string;
  eyebrow: string;
  heading: ReactNode;
  lead?: ReactNode;
  children: ReactNode;
};

export function Section({ id, eyebrow, heading, lead, children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="py-24 sm:py-36">
      <Container className="flex flex-col gap-12">
        <hr className="rule" />
        <Reveal className="flex flex-col gap-5">
          <header className="flex flex-col gap-5">
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={`${id}-h`} className="h-section max-w-4xl">
            {typeof heading === "string" ? <Rich>{heading}</Rich> : heading}
          </h2>
          {lead ? <p className="max-w-2xl text-text-2">{lead}</p> : null}
          </header>
        </Reveal>
        <Reveal className="flex flex-col gap-12">{children}</Reveal>
      </Container>
    </section>
  );
}
