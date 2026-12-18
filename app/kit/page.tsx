import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata: Metadata = {
  title: "Design kit",
  robots: { index: false, follow: false },
};

type Swatch = { token: string; cls: string; note: string };

const SWATCHES: Swatch[] = [
  { token: "--bg", cls: "bg-bg", note: "Page" },
  { token: "--surface", cls: "bg-surface", note: "Cards, inputs" },
  { token: "--surface-2", cls: "bg-surface-2", note: "Chips, subtle fill" },
  { token: "--line", cls: "bg-line", note: "Hairlines (decorative)" },
  { token: "--field-border", cls: "bg-field", note: "Input and outline borders" },
  { token: "--text", cls: "bg-text", note: "Headings, body" },
  { token: "--text-2", cls: "bg-text-2", note: "Secondary body" },
  { token: "--muted", cls: "bg-muted", note: "Captions, nav" },
  { token: "--accent", cls: "bg-accent", note: "Lime fill" },
  { token: "--accent-text", cls: "bg-accent-text", note: "Accent as text" },
  { token: "--ink", cls: "bg-ink", note: "Ink pills, focus ring" },
  { token: "--ok", cls: "bg-ok", note: "Success, live" },
  { token: "--warn", cls: "bg-warn", note: "In development" },
  { token: "--error", cls: "bg-error", note: "Form errors" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-6">
      <hr className="rule" />
      <h2 className="eyebrow">{title}</h2>
      {children}
    </section>
  );
}

export default function KitPage() {
  // Development reference only; not part of the shipped site.
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <span className="text-xl font-extrabold tracking-[-0.04em]">
            insanedev<span className="text-accent-text">.</span>{" "}
            <span className="text-base font-medium text-muted">design kit</span>
          </span>
          <ThemeToggle />
        </div>
      </header>

      <main id="main" className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 py-16">
        <div className="flex flex-col gap-6">
          <p className="eyebrow">Phase 1 · Graphite &amp; Lime</p>
          <h1 className="display">
            Full-stack. <span className="hl">Fully</span> shipped.
          </h1>
          <p className="max-w-2xl text-text-2">
            Body text at the site size. Use the toggle (light, dark) or add{" "}
            <code>?theme=light</code> / <code>?theme=dark</code> to the URL to preview a
            theme without saving it.
          </p>
        </div>

        <Section title="Colour tokens">
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {SWATCHES.map((s) => (
              <li key={s.token} className="flex flex-col gap-2">
                <span className={`h-16 rounded-2xl border border-field/40 ${s.cls}`} />
                <span className="text-base font-semibold">{s.token}</span>
                <span className="text-sm text-muted">{s.note}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Type scale">
          <p className="h-section">Section heading</p>
          <p className="h-card">Card heading for a project or service</p>
          <p className="eyebrow">Eyebrow label</p>
          <p>
            Body copy at the site size. Multi-tenant architecture, accounts and roles,
            billing, admin panels, and a codebase your next developer can read.{" "}
            <a href="#main" className="link">
              A text link
            </a>{" "}
            uses the accent-text token.
          </p>
          <p className="text-muted">Muted copy for captions and metadata.</p>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-wrap items-center gap-4">
            <button className="btn btn-primary">Get a free project estimate</button>
            <button className="btn btn-ink">Start a project</button>
            <button className="btn btn-outline">See selected work</button>
            <button className="btn btn-primary" disabled>
              Disabled
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button className="btn btn-sm btn-primary">Start a project</button>
            <button className="btn btn-sm btn-ink">Nav size</button>
            <button className="btn btn-sm btn-outline">Outline</button>
          </div>
        </Section>

        <Section title="Tiles and bento">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="tile tile-hover flex flex-col gap-3">
              <p className="h-card">SaaS and multi-tenant platforms</p>
              <p className="text-text-2">Hover for the lime (dark) or ink (light) border.</p>
            </div>
            <div className="tile tile-hover flex flex-col gap-3">
              <p className="h-card">Websites that bring in enquiries</p>
              <p className="text-text-2">Surface fill with a hairline border.</p>
            </div>
            <div className="tile tile-accent flex flex-col gap-3">
              <p className="h-card">5 years</p>
              <p>Solid lime tile, dark text. Ink border in light so the edge shows.</p>
            </div>
          </div>
        </Section>

        <Section title="Chips and status pills">
          <div className="flex flex-wrap gap-3">
            <span className="chip chip-static">Next.js</span>
            <span className="chip chip-static">Laravel</span>
            <span className="chip chip-static">PostgreSQL</span>
            <button className="chip" aria-pressed="false">
              SaaS / multi-tenant
            </button>
            <button className="chip" aria-pressed="true">
              Business website
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="pill pill-live">Live ↗</span>
            <span className="pill pill-dev">In development</span>
            <span className="pill border border-line text-ok">
              <span className="size-2 rounded-full bg-ok" aria-hidden="true" />
              Taking new projects
            </span>
            <span className="pill border border-line text-warn">Warning text</span>
            <span className="pill border border-line text-error">Error text</span>
          </div>
        </Section>

        <Section title="Form fields">
          <form className="grid gap-5 md:grid-cols-2" aria-label="Kit example form">
            <div>
              <label className="field-label" htmlFor="k-name">Your name</label>
              <input id="k-name" className="field" placeholder="Jane Founder" />
            </div>
            <div>
              <label className="field-label" htmlFor="k-email">Email</label>
              <input id="k-email" className="field" type="email" defaultValue="not-an-email" aria-invalid="true" aria-describedby="k-email-err" />
              <p id="k-email-err" className="field-error">That email doesn’t look right.</p>
            </div>
            <div className="md:col-span-2">
              <label className="field-label" htmlFor="k-goal">What are you trying to achieve?</label>
              <textarea id="k-goal" className="field" placeholder="Who is it for and what should it do?" />
            </div>
            <div className="md:col-span-2 flex flex-wrap gap-3">
              <label className="chip">
                <input type="checkbox" className="visually-hidden" defaultChecked /> SaaS / multi-tenant
              </label>
              <label className="chip">
                <input type="checkbox" className="visually-hidden" /> AI feature
              </label>
              <button type="button" className="btn btn-primary">Send enquiry</button>
            </div>
          </form>
        </Section>

        <Section title="Highlight word, both themes">
          <p className="display">
            Ship the <span className="hl">product</span>.
          </p>
          <p className="text-muted">
            Dark: lime text. Light: lime marker block behind ink text, because lime text
            on the light background is only 1.15:1.
          </p>
        </Section>
      </main>

      {/* Open question 7 in docs/13: the board's work section is a fixed light band. */}
      <section
        className="px-6 py-16"
        style={{ background: "#F2F3F4", color: "#111214" }}
        aria-label="Fixed light band example"
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-4">
          <p className="eyebrow" style={{ color: "#4B4F55" }}>
            Fixed light band (the canvas work section, same in both themes)
          </p>
          <hr style={{ border: 0, borderTop: "2px solid #111214" }} />
          <div className="flex items-center justify-between gap-4 py-2">
            <p className="h-card">Sessionora</p>
            <span className="pill" style={{ background: "#111214", color: "#C6F432" }}>
              Live ↗
            </span>
          </div>
          <hr style={{ border: 0, borderTop: "1px solid #C7CACF" }} />
          <div className="flex items-center justify-between gap-4 py-2">
            <p className="h-card">Ecommify</p>
            <span className="pill" style={{ border: "1.5px solid #6B7078", color: "#2B2E33" }}>
              In development
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
