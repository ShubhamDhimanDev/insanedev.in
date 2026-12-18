# 15. Build plan for insanedev.in

A plan for building the site from the decisions in [13](13-graphite-lime-theme.md) and the copy in [14](14-copy-draft.md). **Nothing has been built.** This file is a proposal; the decisions in section 9 are yours.

AGENTS.md says this Next.js has breaking changes, so before writing the plan I read the installed docs in `node_modules/next/dist/docs/app/`. Section 1 lists what I found and how it changes the build. Section 2 onward is the plan.

## 1. What the installed Next.js docs say (and what it changes)

The project is on **Next.js 16.5.2, React 19.3.1, Tailwind 4.3.3, ESLint 10**. The scaffold's `next.config.ts` already sets `cacheComponents: true`, `partialPrefetching: true`, a Tailwind Turbopack loader rule and `experimental.agentFeedback: true`.

| Topic | What the docs say | Effect on this build |
|---|---|---|
| **Cache Components** (`getting-started/caching.md`, `config/next-config-js/cacheComponents.md`) | Data is dynamic by default. Pages prerender a static shell; anything that reads request data or uncached async data must sit in `<Suspense>`, or the route is "blocking". `Math.random()`, `Date.now()` and `crypto.randomUUID()` need explicit handling. The `runtime` segment config is not supported. | The site content is all static, so the page prerenders fully. **Do not call `new Date()` for the footer year during render**; use a constant, or wrap it in `use cache`. Don't export `runtime` anywhere. |
| **Theme flash** (`guides/preventing-flash-before-hydration.md`) | The recommended way to avoid a theme flash is an inline `<script>` in `<head>` that sets `data-theme` on `<html>` before first paint, with `suppressHydrationWarning` on `<html>`. | Matches the toggle design in [13](13-graphite-lime-theme.md). The doc's example only reads `localStorage`; mine also has to check `prefers-color-scheme` when no choice is saved. |
| **Strict CSP** (`guides/content-security-policy.md`) | Nonce-based CSP **requires dynamic rendering**; static pages can't receive a nonce. | A nonce CSP would make every page dynamic and defeat the static shell. Plan: no nonce CSP in v1. Use other security headers (`X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors` via `X-Frame-Options`) in `next.config.ts`. Revisit hash-based CSP later if needed. |
| **Fonts** (`getting-started/fonts.md`) | `next/font/google` self-hosts fonts, preloads them, and generates a metrics-adjusted fallback. Default `display` is `swap`. | Use it for Bricolage Grotesque (variable, `opsz` and `wght` axes). The font is applied through the `variable` CSS custom property, as the scaffold already does for Geist. Replace the scaffold's Geist imports and the hard-coded `Arial` in `globals.css`. |
| **Tailwind** (`getting-started/css.md`) | Install `tailwindcss` and `@tailwindcss/turbopack` and add a `turbopack.rules` entry for `*.css`; the webpack path needs `@tailwindcss/postcss` instead. | The scaffold already matches this. Use Turbopack for dev and build; don't switch to `--webpack` without adding PostCSS. |
| **Forms and Server Actions** (`guides/forms.md`, `guides/server-actions.md`) | Server Actions work with `<form action={fn}>`. Always verify authorisation inside the action. Next.js compares `Origin` to `Host` as a CSRF check; behind a proxy you may need `serverActions.allowedOrigins`. | The enquiry form can be a Server Action or a Route Handler. See section 5. If the host puts a proxy in front, set `allowedOrigins`. |
| **Route Handlers with Cache Components** (`getting-started/route-handlers.md`) | `GET` handlers follow the same prerendering model as pages; static ones prerender at build time. | `robots`, `sitemap` and `llms.txt` can be static. The form `POST` handler runs at request time. |
| **JSON-LD** (`guides/json-ld.md`) | Render structured data as a `<script type="application/ld+json">` in a layout or page. `JSON.stringify` does not sanitise; replace `<` with `<`. | Use it for `Person` + `ProfessionalService` ([14](14-copy-draft.md) section 15). Keep the `<` replacement. |
| **Metadata files** (`api-reference/file-conventions/metadata/`) | File conventions exist for `robots`, `sitemap`, `manifest`, `opengraph-image`, app icons. | Use `app/robots.ts`, `app/sitemap.ts`, `app/opengraph-image.tsx`, `app/icon`. |
| **Layout types** | The scaffold uses a global `LayoutProps<"/">` type. | Keep that style. Check that route types are generated after the first `next dev`/`next build`, since the scaffold's `tsconfig` includes `.next/types`. |
| **Deploying** (`getting-started/deploying.md`) | A Node.js server (`next build` then `next start`) supports all features. The docs list Hostinger among platforms. | Hosting choice is yours; see section 8. |

I have **not** yet run the dev server or a build, so none of this is verified in practice.

## 2. Principles

1. **Static by default.** The homepage should be fully prerendered. Only the form endpoint and the theme preference are dynamic.
2. **Content in one typed file.** Pryon's `lib/site.ts` pattern ([10](10-pryon-technology-analysis.md)): one typed data module feeds the UI, JSON-LD, `llms.txt` and the sitemap. Copy from [14](14-copy-draft.md) goes there, so edits happen in one place.
3. **No placeholders ship.** Every `[YOUR INPUT]` becomes a required field in the data file; a check fails the build if any remains in production.
4. **Honesty rules carry over from Pryon:** no invented numbers, clients or testimonials.
5. **Accessibility is a requirement, not polish:** WCAG AA minimum, visible focus, keyboard-operable, `prefers-reduced-motion` respected, the contrast table in [13](13-graphite-lime-theme.md).
6. **Lean.** No UI kit, no animation library unless a specific effect needs it. Tailwind plus a few small client components.

## 3. Proposed structure

```
app/
  layout.tsx            fonts, theme script, metadata, JSON-LD, skip link
  page.tsx              homepage (all sections, static)
  globals.css           tokens (dark + light), Tailwind @theme inline
  work/[slug]/page.tsx  case-study pages (phase 3)
  api/enquiry/route.ts  POST: validate, store, email
  robots.ts  sitemap.ts  opengraph-image.tsx  icon.tsx
  llms.txt/route.ts     static, built from site data
components/
  Nav.tsx  Hero.tsx  StackStrip.tsx  Services.tsx  Work.tsx
  Process.tsx  Pricing.tsx  Faq.tsx  About.tsx  Contact.tsx  Footer.tsx
  ThemeToggle.tsx       client
  ThemeScript.tsx       inline pre-paint script
  EnquiryForm.tsx       client
  Reveal.tsx            client, one-shot reveal, reduced-motion aware
lib/
  site.ts               typed content (copy, projects, links, FAQ)
  schema.ts             zod schema shared by form and API
  server/               rate limit, store, mail (server only)
public/
  work/                 real project screenshots (optimised)
```

The scaffold files to replace: `app/page.tsx` (Next starter), `app/layout.tsx` (Geist, "Create Next App" metadata), `app/globals.css` (starter tokens), and the default SVGs in `public/`.

## 4. Build phases

Each phase ends in something you can look at. I would stop for your review at the end of phases 1, 2 and 4.

### Phase 0: groundwork (about half a day)
- Read-through of `package.json`, `next.config.ts`; run `npm run dev` and `npm run build` on the untouched scaffold to confirm the toolchain works (including the Tailwind Turbopack rule and Cache Components).
- Remove the starter content. Add `lib/site.ts` with the copy from [14](14-copy-draft.md) and placeholders typed as required.
- Add dependencies: `zod`. Possibly `resend` or `nodemailer` (see section 5). Nothing else yet.
- Commit a clean baseline (you decide when to commit).

### Phase 1: design system and theme (about 1 day)
- Tokens from [13](13-graphite-lime-theme.md) as CSS custom properties for `[data-theme="dark"]` and `[data-theme="light"]`, mapped in Tailwind through `@theme inline`.
- Bricolage Grotesque via `next/font/google` with the weights and axes in 13.
- Theme script, `ThemeToggle` (system, light, dark), `color-scheme`, `theme-color` meta for both modes.
- A **kit page** (not shipped) showing buttons, tiles, chips, inputs and status colours in both themes, so the light version can be judged visually. This is where the light palette gets reviewed.
- **Review point:** you look at dark and light.

### Phase 2: static homepage (about 2 to 3 days)
- Build sections in the order of [12](12-recommendations-for-insanedev.md) section 4: nav, hero, stack strip, services, work, process, pricing, FAQ, about, contact (visual only), footer.
- Responsive from 320px up, including the hero at tight tracking.
- Placeholders show a visible "TODO" style in dev so nothing slips through.
- Real project screenshots, optimised with `next/image`, with alt text that describes them.
- **Review point:** you read the page with your real copy and give feedback.

### Phase 3: the form and lead plumbing (about 1 to 2 days)
- Enquiry endpoint and form (section 5).
- Analytics events on CTA clicks and form submit (section 6).
- Cross-links to Pryon, and the matching line for the Pryon site (separate repo).

### Phase 4: polish, SEO and launch checks (about 1 to 2 days)
- Metadata, Open Graph image, JSON-LD, `robots`, `sitemap`, `llms.txt`.
- Motion: one effect per section, once, with a reduced-motion fallback.
- Accessibility pass (keyboard, screen reader spot check, contrast), Lighthouse run, real-device check.
- Security headers. A build-time check that no `[YOUR INPUT]` remains.
- **Review point:** pre-launch.

### Phase 5: after launch (optional, ordered by value)
- Case-study pages for Sessionora and Ecommify.
- Testimonial, once you have a real one.
- Lead magnet ("how I scope a SaaS project" PDF), blog for AEO as Pryon does.
- A second-pass design review of the light theme.

Estimates are rough working-day figures for the build itself and **exclude** the time you need to produce the content in [14](14-copy-draft.md) section 16, which is the likely bottleneck.

## 5. The enquiry form

Pryon's pattern ([10](10-pryon-technology-analysis.md)): zod validation, honeypot, same-origin check, rate limit (5 per 10 minutes), save first and email after. Adapt it, not copy it.

**Decisions to make:**

| Question | Options | My lean |
|---|---|---|
| Server Action or Route Handler | Server Action is simpler with `<form action>` and progressive enhancement. A Route Handler is easier to rate-limit by IP and to test with `curl` | Route Handler (`app/api/enquiry/route.ts`), mirroring Pryon, so the same validation and rate-limit code can be reused |
| Where to store enquiries | (a) email only; (b) database table; (c) a Google Sheet or Airtable | (b) if the host gives you MySQL or Postgres, else (a) plus a log. Save before emailing, so a mail failure doesn't lose a lead |
| How to send email | Resend, Postmark, SMTP via the domain's mailbox | `[YOUR INPUT: do you have an SMTP mailbox on insanedev.in?]` SMTP via `nodemailer` avoids a new vendor; Resend is simpler |
| Rate limiting | In-memory per process, or a shared store | In-memory is enough on a single Node process; it resets on restart and doesn't work across several instances. Fine for a personal site |
| Spam | Honeypot plus rate limit; Turnstile or hCaptcha if spam appears | Start with honeypot and rate limit |
| Notification | Email only, or also a WhatsApp or Telegram push | Email first; a push for speed of reply is a cheap later add |

**Behaviour to implement** (copy and states are in [14](14-copy-draft.md) section 12): `aria-live` status, field-level errors, keep input on failure, `mailto:` fallback, double-submit prevention, no page reload required.

**Secrets:** SMTP or API keys and the database URL live in environment variables only (`.env*` is already git-ignored). Never in client code.

## 6. Analytics and measurement

The research found no verified conversion data ([01](01-research-summary.md)), so measure your own.

- A privacy-light tool (Plausible, Umami, or Vercel/host analytics). See `guides/analytics.md` in the Next docs for the supported approaches. `[YOUR INPUT: which tool]`
- Events: click on each CTA (nav, hero, services, final), form start, form submit, form error, email click, booking-link click, Pryon link click, theme toggle.
- UTM handling: store `utm_*` and `referrer` with the enquiry so you know which channel produced it.
- Keep a short monthly review: visits, enquiry rate, source of each enquiry.

## 7. SEO and AI-search tasks

- Per-page metadata and canonical URL on the final domain.
- JSON-LD: `Person`, `ProfessionalService`, `WebSite`; `sameAs` links to GitHub, LinkedIn and Pryon.
- `llms.txt` built from `lib/site.ts`, as on Pryon.
- Sitemap and robots; the OG image generated from the hero.
- Real headings structure: one H1, H2 per section; descriptive link text; image alt.
- Pre-launch: redirect map from old insanedev.in URLs if any are indexed `[YOUR INPUT: do any old pages rank or have inbound links?]`.

## 8. Deployment

Not decided. The Next docs say a Node.js server supports all features, and list Hostinger among options (`getting-started/deploying.md`). You have a Hostinger connector configured in this environment, but I have **not** checked your hosting plan, the domain's current DNS, or what runs at insanedev.in today.

Before deploying I'd need: which host and plan, whether a database is available, how email is sent, and what to do about the old site (keep it until the new one is verified; I'd confirm with you before any deploy or DNS change).

## 9. Decisions and inputs needed from you

| # | Item | Needed by |
|---|---|---|
| 1 | Go-ahead to start phase 0 and 1 (I'd scaffold code in this repo; nothing is deployed or committed without asking) | Start |
| 2 | Hero headline pick (A to D) and the facts table in [14](14-copy-draft.md) | Phase 2 |
| 3 | Pricing model and numbers | Phase 2 |
| 4 | Project one-liners, screenshots, Ecommify status, Smart Move description | Phase 2 |
| 5 | Form: storage, email method, domain mailbox | Phase 3 |
| 6 | Analytics tool | Phase 3 |
| 7 | Keep the work section as a fixed light band in dark mode, or follow the theme ([13](13-graphite-lime-theme.md) section 7) | Phase 1 |
| 8 | Testimonial, photo, About details | Before launch |
| 9 | Host, plan, DNS and the fate of the old site | Before launch |

## 10. Risks

- **Content is the bottleneck.** The code is a few days; verified numbers, a testimonial, pricing and a photo take longer and decide how well the site converts.
- **The light theme is unreviewed.** It is derived, not designed. Phase 1's kit page exists to catch problems early.
- **Cache Components is a newer model.** Some habits from older Next.js (a `new Date()` in a component, reading cookies in a layout) cause blocking-route errors. The build and dev overlay will show them; the fix is `Suspense` or `use cache`.
- **Unverified claims from the canvas draft** ([14](14-copy-draft.md) section 6) must not ship.
- **Overlap with Pryon.** Shared projects (Sessionora, Smart Move) must read the same on both sites, and the Pryon site needs a matching link.
