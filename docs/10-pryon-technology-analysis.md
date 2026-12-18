# 10. Pryon Technologies Repo Analysis

Repo: `ShubhamDhimanDev/pryon-technology` (the user's own company site). I shallow-cloned it and read the brand guide PDF, `docs/`, `app/`, `components/`, `lib/`, `db/` and config. I did not run it, view it in a browser, or read the git history (the clone was depth 1; the head commit is "Merge pull request #5 from ShubhamDhimanDev/dev"). Nothing below is a measured result.

## What it is

A company website for Pryon Technologies (websites, Shopify, SEO/AEO, custom software, AI automation) with a lead pipeline, an admin panel, a blog, and a way for Claude to publish posts.

| Area | Detail |
|---|---|
| Framework | Next.js 16.5.1, React 19.2.8, TypeScript, Tailwind CSS 4 |
| Motion | `motion` 14 (Framer Motion's successor), plus CSS keyframes |
| Data | MySQL / MariaDB via `mysql2`, schema in `db/schema.sql` |
| Email | `nodemailer`, SMTP settings stored encrypted in the database |
| Blog editor | TipTap |
| Images | `sharp` re-encodes uploads |
| Other | `cobe` (dotted globe), `flag-icons`, `lucide-react`, `zod` 4, `sanitize-html`, `@modelcontextprotocol/server` |
| Hosting | One Node process behind nginx on a VPS, run with pm2 (`docs/DEPLOY.md`) |
| Size | 177 tracked files |

## Page structure (from `app/page.tsx`)

In order:

1. Navbar (full bar, turns into a floating pill after 60% of the viewport)
2. Hero: "Technology that moves business forward." + product carousel
3. Partner strip ("Platforms we build with")
4. CTA band
5. Statement (navy, pinned, words light up on scroll)
6. CTA band (navy)
7. Journey (pinned: 6 services as one customer journey, search to dashboard)
8. CTA band
9. Work (navy: 6 products)
10. CTA band (navy)
11. Locations (dotted globe, 6 places)
12. CTA band (mist)
13. Bento ("Why Pryon", 6 tiles)
14. CTA band
15. Process (4 steps)
16. CTA band
17. Blog section
18. FAQ (8 questions)
19. Contact (navy, enquiry form)
20. Footer, plus an enquiry popup mounted on the page

Their own QA note puts the built page at about 13,249px, 14.7 screens at 1440x900, down from 19.6.

## How it generates leads

| Mechanism | Where | Notes |
|---|---|---|
| Primary CTA in nav | `Navbar.tsx` | "Start a project", sticky |
| Hero CTA | `Hero.tsx` | "Start a project" (gradient button) + text link "See what we build" |
| CTA band after almost every section | `SectionCta.tsx` | "Get Free Consultation" with the line "Fill in the form and we reply within one business day." Tone matches the section above |
| Timed popup | `EnquiryPopup.tsx` | Opens 1.5s after load, **on every load**, unless the URL is `#contact`. Native `<dialog>` |
| Enquiry form | `EnquiryForm.tsx` | Name, phone/WhatsApp, email, service chips (6), project details. Company and budget are folded into an optional section |
| Company deck download | `DeckDialog.tsx`, nav | Name, email, phone gate a PDF (`Pryon-Technologies-Company-Overview.pdf`). The details are saved as a lead through the same endpoint, so the team knows who took the deck |
| Source tracking | `EnquiryForm.tsx` | Sends `utm_source` or `document.referrer` with the lead |
| Lead pipeline | `lib/server/leads.ts`, admin | Saved to the DB before email is sent. Statuses: new, contacted, qualified, won, lost, spam. Email delivery status and a "send again". CSV export |
| Reply promise | Contact, popup, CTA bands | "We reply within one business day and set up a free discovery call" |
| Spam control | `app/api/enquiry/route.ts` | Same-origin check, honeypot field, 5 enquiries per visitor per 10 minutes, 20 KB body limit, zod validation |
| Search and AI visibility | `app/page.tsx`, `llms.txt`, blog | JSON-LD (Organization, WebSite, WebPage, ProfessionalService, FAQPage), `llms.txt` built from site data, RSS, sitemap, blog posts with a "short answer", takeaways and FAQ markup, `robots`, OG image |

## Content they publish

All in `lib/site.ts` as typed data, shared by the pages, the JSON-LD and `llms.txt`.

- **Positioning:** tagline "Technology That Moves Business Forward." Support line "Build smarter. Market better. Scale faster."
- **Services (6):** Website Development, Shopify Development, SEO & AEO, Custom Software & Web Apps, AI & Automation, Integrations & Payments. Each has a tag, description and 3 bullet points.
- **Projects (6, each with a live URL):** Sessionora (booking SaaS), Ecommify (store platform SaaS), Il Mondo (restaurant, Leipzig), Tiro Mobile Tyres (Melbourne), Smart Move Education Group (UK education consultancy), Mattress Fitness (Shopify, Texas). Each has a type, a summary and tags.
- **Why (5):** One team idea to launch; Built to be found; Plain-language communication; You own what we build; Support after launch.
- **Process (4):** Discover, Plan, Build, Launch & grow. Discovery is "a free call... You leave with a clear next step, hire us or not." Plan produces "a written scope, timeline and fixed quote".
- **FAQ (8):** what Pryon does, SEO vs AEO, Shopify, custom software, cost, timeline, what can be automated, post-launch support.
- **Partners (8):** Shopify Partners, Meta, Google, Razorpay, Cashfree, AiSensy, AiTrillion, XIRCLS.
- **Locations (6):** India, Germany, Australia, US, UK, Dubai.

## Design decisions worth noting

From `docs/REDESIGN-PLAN.md` and the code:

1. **A documented audit before the redesign.** The plan lists what read as generic (placeholder art, one repeated template, wireframe visuals, too many effects, small heavy type, scroll fatigue) and measures competitor headline sizes (Apple, Linear, Stripe, Vercel, Raycast).
2. **Direction in one line:** "Show the work. Say less. Move once." One idea per screen, every visual real, one motion effect per section played once, a light page with three navy chapters, one gradient per screen at most.
3. **Signature idea:** the six services told as one customer's journey (search > website > store > payment > follow-up > dashboard). Screens are labelled "Illustrative example", with no client names or results.
4. **Performance budget:** LCP under 2.5s, INP under 200ms, CLS under 0.1, no new animation libraries. Their QA: LCP 1.7-1.8s on throttled mobile in a local production build, layout shift 0.02 or less, no horizontal scroll from 320 to 1920px. These are their own numbers from a local build and will differ on real hosting.
5. **Motion discipline:** pinned (scroll-driven) sections only on desktop with motion allowed; below 1024px or with reduced motion they become plain stacked content. All pinned content is real DOM text.
6. **Deliberately skipped:** liquid glass, neon glow, 3D tilt, custom cursors, WebGL distortion, smooth-scroll hijacking, because they "date fast and work against clean and neat". The hero does use a 3D cover-flow carousel (`.cover-stage`).
7. **Honesty rules** (`docs/HOMEPAGE-PLAN.md`): no invented client numbers, logos or testimonials; charts must be public thresholds, labelled illustrative models, or visitor-driven calculators; AI images carry no readable text or logos.
8. **Accessibility baked in:** `prefers-reduced-motion` handled in both CSS and JS, native `<dialog>` for popups (focus trap, Esc), `aria-live` form status, honeypot hidden from assistive tech, decorative images given an empty `alt`, and a WCAG AA contrast rule for brand pairs.

## Strengths

- **Everything a lead needs to arrive safely:** validation, rate limit, honeypot, lead saved before email, delivery status tracked, admin triage.
- **One source of truth:** `lib/site.ts` feeds the UI, structured data and `llms.txt`.
- **Honest proof:** real project names with live links and outcome-free summaries instead of invented numbers.
- **AEO as a feature:** blog posts are built to be quoted (short answer, takeaways, FAQ markup), and Claude can publish them through an MCP connector with scoped permissions and an audit log.
- **Documented decisions:** the plans record why, not just what.
- **Brand discipline:** the brand PDF's rules (gradient only on selected CTAs, 60/25/10/5 color balance, never retype the logo) show up in the code.

## Gaps and risks (observations, not measured)

| Observation | Why it matters |
|---|---|
| The popup opens 1.5s after **every** load | The research in [02-lead-generation-playbook.md](02-lead-generation-playbook.md) cites David Walsh listing exit pop-ups as a dated pattern and says visitors want clarity before action. A timed popup on every visit may annoy returning visitors. No data here either way, so it is worth A/B testing |
| No testimonials or quoted results anywhere | Consistent with the honesty rule, but the research ranks testimonials among the strongest trust signals. A real, named quote from a client such as Sessionora would add proof without inventing anything |
| Project cards have no outcomes | Summaries describe what was built, not the result. The research favors problem, approach and outcome. Even one real number per project, if true, would strengthen them |
| No pricing, only a budget field | The FAQ says a fixed quote follows a discovery call. Price anchors filter leads, so consider "starting from" ranges if the business is comfortable with them |
| Social links are empty placeholders | `CONTACT.socials` in `lib/site.ts` has empty URLs, shown as plain text. They are flagged "before launch" in their own plan |
| The team photo is AI-generated | Their plan flags it; a real team photo would be better, in line with the brand guide's "real teams, founders, operators" |
| Contact email consistency | `SITE.email` and `.env.example` use `info@pryontechnologies.com` while the redesign plan says to confirm `hello@pryon.in`. Their own to-do |
| Open QA items | Safari/Firefox, a real phone, a Lighthouse run on the live domain, real email delivery. All listed as still to do in `REDESIGN-PLAN.md` §10 |
| `priority` on `next/image` | The plan notes Next 16 deprecates it in favor of `preload`, and `Navbar.tsx` still uses `priority` |

## What this shows about the user's working style

(For consistency in future work, based only on this repo.)

- Writes plan documents before building, with a build order, a "done means" list and honesty rules.
- Prefers real data and labelled illustrations to invented proof.
- Keeps accessibility and reduced-motion fallbacks as requirements, not extras.
- Uses Claude as a collaborator across the stack, including a production MCP integration.

## Files worth reading first if you reuse patterns

| Pattern | File |
|---|---|
| Typed site data feeding UI, JSON-LD and `llms.txt` | `lib/site.ts`, `app/page.tsx`, `app/llms.txt/route.ts` |
| Enquiry API with spam control and "save first, email after" | `app/api/enquiry/route.ts`, `lib/server/leads.ts`, `lib/server/mail.ts` |
| Lead-form UX (service chips, optional fields, honeypot, aria-live) | `components/EnquiryForm.tsx` |
| Native `<dialog>` popup with focus handling | `components/EnquiryPopup.tsx`, `components/DeckDialog.tsx` |
| Pinned sections with a no-pin fallback | `components/Statement.tsx`, `components/Journey.tsx`, `.pin` rules in `app/globals.css` |
| Reveal and clip-path motion helpers | `components/motion.tsx` |
| Pill button with arrow swap | `components/Buttons.tsx` |
| Design tokens in CSS | `app/globals.css` (`@theme inline`) |
