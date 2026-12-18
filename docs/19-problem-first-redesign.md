# 19. Problem-first redesign (2026-12-18)

The page used to describe a developer: services, a project list, a process. Every section except Selected work was text. It now presents Shubham as **the person who fixes a specific business problem**, and most sections carry an icon, an animated SVG or an interaction.

## What the research said

Short, honest summary. Most sources are advice articles, not studies; nobody publishes measured conversion data for freelancer sites (see [06](06-mistakes-and-gaps.md)).

| Finding | Source | Used for |
|---|---|---|
| Lead with the business problem and the stakes, then the result. Portfolios written for other developers are the common mistake | [DEV Community](https://dev.to/thebitforge/how-to-write-a-developer-portfolio-that-reads-like-business-results-not-a-resume-2khh), [Dice](https://www.dice.com/career-advice/building-a-portfolio-that-reflects-teamwork-and-problem-solving-abilities), [Ruul](https://ruul.io/blog/freelance-portfolio-tips) | Whole page order; "Problems I solve" replaces "Services" |
| Of three ways to tell a feature story (function list, task list, problem-oriented), the problem-oriented one persuades best; a function list is weakest | [Evil Martians, 100 landing pages](https://evilmartians.com/chronicles/we-studied-100-devtool-landing-pages-here-is-what-actually-works-in-2025) | Each problem is written as *what you're seeing / what I do / what changes* |
| Good hero: bold headline, a product visual, two CTAs with different weight, an eyebrow, trust right after the hero | same | Hero board, two CTAs, count-up proof row directly under it |
| Real freelancers who sell to businesses write tiles as situations ("Built it with Lovable or Cursor? I audit, secure and refactor it"), publish a "rescue" offer and compare in-house vs freelance vs agency | [liviu.dev](https://liviu.dev/) (headline "Solving problems through software"), [jasminshukla.com](https://www.jasminshukla.com/hire-laravel-developer) | Problem tabs phrased as the client's sentence; before/after section |
| Generalist productized-service sites score lower; strongest ones narrow the message and show a simple workflow | [Nano Globals roundup](https://nanoglobals.com/productized-service-websites/) | Kept the SaaS niche in the eyebrow; four-step process |
| Clarity beats technical flash; show what you do, your stack, relevant examples, how to contact | [Twine](https://www.twine.net/blog/best-freelance-developer-portfolio-examples/) | Motion supports the message and never replaces text |

Not adopted: published prices (you decided pricing depends on the project, [14](14-copy-draft.md) section 17) and testimonials from clients who did not give one.

## Motion and interaction ideas taken from freefrontend.com

Categories browsed on [freefrontend.com/css-code-examples](https://freefrontend.com/css-code-examples/): scroll-driven animations, stroke-dashoffset (SVG drawing), border animations / `@property`, animated counters, data visualisation, text highlight, marquee, hover and tilt effects, flashlight (pointer spotlight), staggered and reveal animations, `::details-content`.

| Idea | Where it is on the site |
|---|---|
| Scroll-driven animation (`animation-timeline: scroll()`) | Lime scroll-progress bar across the top |
| SVG stroke drawing (`stroke-dashoffset`) | Response-time curve (Slow scene), connector lines (Rescue scene) |
| `@property` animated conic border | Hero board border |
| Flashlight / pointer spotlight | `.glow` cards (work, process, pricing, about) via one `PointerGlow` listener |
| Marquee | "Tools I use to fix it" strip, pauses on hover |
| Staggered reveal | Process steps and panel blocks (`--i` delay) |
| Animated counters | Hero and About numbers (5 years, 6 countries, 7 live products) |
| Before/after comparison slider | "What 'fixed' looks like" (native range input over two clipped layers) |
| `::details-content` transition | FAQ opens smoothly where supported |
| Status board loop (pure CSS crossfade) | Hero "Problems → solved" list |

## What changed

| Area | Before | Now |
|---|---|---|
| Hero | "SaaS products, built and shipped." + proof line | "Software problems, **solved** and shipped." Problem chips that open the matching tab, looping status board, count-up numbers |
| Stack strip | Static chips | Marquee, relabelled "Tools I use to fix it" |
| Services | 4 text tiles | **Problems I solve**: six problems as tabs, each with an animated scene, *seeing / doing / changes*, "seen in" proof and a CTA that ticks the matching box in the enquiry form |
| (new) | | **Before / after** slider |
| Work | Cards with summary | Same cards plus a **"Problem it solves"** line each, image zoom, spotlight |
| Process | Four text tiles | Icons, staggered entry, connector line that draws itself |
| Pricing | Three text tiles | Icons, spotlight |
| About | One text tile | Count-ups and country pills |
| Testimonial | Text | Large quote mark that drifts |

Files: `components/Problems.tsx`, `ProblemExplorer.tsx` (client), `Scenes.tsx`, `Fixed.tsx`, `Compare.tsx` (client), `Icon.tsx`, `CountUp.tsx` (client), `PointerGlow.tsx` (client). Content in `lib/site.ts` (`HERO`, `STATS`, `PROBLEMS`, `COMPARE`, `WORK.projects[].solves`). CSS is at the end of `app/globals.css`.

## Rules the new code follows

- **No invented proof.** Problem text is written from the client's side but the proof lines only repeat facts already on the site (projects, the 1M-row migration, resume parsing, chatbots). The "solves" line on each project describes what the product does for its users, not a result.
- The before/after example is labelled *illustrative*. The hero board has no numbers.
- **Reduced motion:** every animation sits under `html.motion-ok` (set only when the visitor has no reduced-motion preference). Without it each scene shows its finished state, the marquee wraps into a normal list and counters show the final numbers.
- Counters render the final number on the server, so they are right without JS and for search.
- Scenes are decorative (`aria-hidden`); the text beside them carries the meaning. The problem tabs follow the WAI-ARIA tabs pattern (arrow keys, Home/End).
- No new dependencies.

## Not verified

- **Phone layout** was only checked by reading the classes; the test browser could not be resized (the site also forbids iframing). Check it on a real phone.
- Browsers without scroll-driven animation or `::details-content` skip those effects silently.
- Il Mondo's "problem" lines and all six problem texts are my wording. Edit anything that is not how you would say it.

---

## Second pass: hero and "too generic" sections (2026-12-18)

Feedback: the hero had a grid/glow backdrop and was generic, and the tools strip and other sections still felt templated.

### Research: six consumer brands

Looked at in the browser: [Apple](https://www.apple.com/iphone/), [AG1](https://drinkag1.com/apac-us), [Needed](https://thisisneeded.com/), [Cymbiotika](https://cymbiotika.com/), [Ritual](https://ritual.com/), [Seed](https://seed.com/). Measured values are the live computed styles at the time of visiting (cookie and discount pop-ups were not clicked).

| Brand | Hero background | Headline | Notable |
|---|---|---|---|
| Apple | White / light grey, no pattern | SF Pro, 600 weight, tight tracking (about -0.01em at 34px page title; product tiles 24-28px) | One statement, one line of subtext, a filled pill and an outline pill, product image carries the page, huge whitespace |
| AG1 | Flat deep teal | Light serif-style display, weight 400, 56px, -0.03em | Small caps eyebrow, one acid-green pill + ghost link, a ticker bar above the nav |
| Needed | Soft pale-blue photographic scene | ABC Arizona Flare Light (serif), weight 300, 60px, -0.03em | Floating outlined callout pills next to the product ("500 mg Omega-3"), white + solid pills |
| Cymbiotika | Warm cream `#FFFAF2` | Grotesk, tight | Opens with a "What's your top priority?" icon-tile quiz |
| Ritual | Full-bleed human photo | CircularXX 450 weight, 40px, one *italic serif* word in the headline | Navy text, quiet nav, transparent "standards" language |
| Seed | Near-black green studio scene | Seed Sans, weight 350, 48px, -0.025em | Small lime badge above the headline, "Take the quiz" pill + text link, ingredient / science storytelling below |

What they share, and what it changed here:

| Pattern | Change |
|---|---|
| No grid, mesh, glow or gradient wash behind the hero. Flat colour or one real scene | Removed the grid and lime glow. Hero is the flat page colour |
| One object carries the hero | A single card: animated scene + "What's your biggest problem right now?" icon tiles (the Cymbiotika / Seed quiz pattern), auto-stepping until the visitor interacts |
| Floating callout pills beside the product (Needed) | Three pills per problem, from real tags ("Multi-tenant", "Online ordering", "Query tuning", etc.) |
| Lighter weight, tighter tracking, shorter lines; a serif next to a sans | Headlines went from 700 to 600, smaller; one word per heading in **Instrument Serif italic** (`*word*` in `lib/site.ts`, rendered by `components/Rich.tsx`) |
| Solid pill + quiet text link; small badge above the headline | "Get a free project estimate" + "See problems I've solved ›" text link; badge replaces the old eyebrow |
| Ingredient / transparency storytelling (Ritual, Seed) | The generic tools marquee became **Build facts**, a supplement-facts-style label: each tool and the job it does for you |
| Product-configurator and scroll storytelling (Apple) | Process became a sticky scroll story with a visual per step; pricing became a **Shape your estimate** configurator (no prices, shows "Small / Medium / Large" and writes a brief into the enquiry form) |
| Big editorial statement text | About opens with a large statement that lights up word by word |

### New / changed files

`components/HeroFix.tsx` (hero card), `Hero.tsx`, `Facts.tsx`, `ProcessStory.tsx` + `ProcessVisuals.tsx`, `PricingBuilder.tsx`, `About.tsx`, `Rich.tsx`. Removed: `StackStrip.tsx`, the old hero grid / board / marquee / timeline CSS. Content: `HERO.picker`, `FACTS`, `PRICING.factors[].options`, `ABOUT.statement`, `PROBLEMS.items[].tags` in `lib/site.ts`. New font in `app/layout.tsx`.

### Honesty notes

- "Build facts" descriptions are general statements about what each tool is for, not claims about client results. Check that you are happy to be tested on every tool listed (PostgreSQL is listed next to MySQL because you have migrated MySQL).
- The estimate size (Small / Medium / Large) is only a rough read of the options chosen, never a price. The brief it writes starts with "Brief:" in the form's goal box.
- The process visuals use generic questions and build names, not client quotes. The "Try it" builds are illustrative; no cadence or timeline is claimed.
- Phone layout is still unchecked visually (see above).

---

## Third pass: full-width hero, journeys, light theme (2026-12-18)

- **Hero:** the "Freelance full-stack developer…" badge is removed (the sentence moved into the subtext, "I'm Shubham, a freelance full-stack developer."). The hero card is gone. The headline is now one huge line of type (`.display-mega`, up to 128px) across the container, with the subtext on the left and the CTAs on the right, then the count-ups and a scroll cue.
- **Journeys:** the old hero card and the tabbed explorer are replaced by one section under the hero, `components/Problems.tsx`. Each of the six problems is a chapter: number, title, the animated scene (sticky on desktop) and a five-stage vertical road — *You're here → First, I look → Then, I build → Launch → You end up here*. The road draws itself and the nodes pop in when the chapter scrolls into view. The CTA still ticks the matching project type in the form (`JourneyCta.tsx`). `PROBLEMS.items[]` gained `first` and `ship`; the other stages reuse `seeing`, `doing`, `changes`.
- **Light theme:** cold grey replaced by warm paper. Page `#f4f2e9`, cards `#fffef9`, wells `#e9e6d8`, lines `#d3cfbd`, text and ink `#141a0f` (a green-tinted black that sits with the lime), muted text `#565b4b`, accent text `#365300`. Lime stays the fill colour, always with dark text. Approximate contrast on the page colour: body text 11:1, muted 6:1, accent text 8:1. Run axe again before launch (docs/17 had it at 0 violations on the old light palette).
- Removed: `HeroFix.tsx`, `ProblemExplorer.tsx`, the hero-card and badge CSS.

Check the new `first` and `ship` lines per problem: they describe how I work (from your earlier answers and the FAQ), not results, but they are my wording.

## Fourth pass: polish and support section

- Hero highlight: `.hl.serif` is now `inline-block` with its own padding, so the lime marker can no longer reach into the line above.
- Removed the dotted `.stage` background (journey scenes and process visuals). Now a flat `--surface-2` panel in both themes.
- Before/after slider: the "Hello? Anyone there?" bubble sat on the slider handle at the default position. It is now left-aligned.
- "How pricing works" (configurator) removed. Replaced by "Support and maintenance" (`components/Support.tsx`, `SupportSystem.tsx`, `SUPPORT` in `lib/site.ts`): the Watch, Fix, Update, Improve loop and three ways to continue (Launch fixes, Monthly support, Hand-over). The CTA writes `After launch: <plan>.` into the enquiry form. No prices or response times on the page. The cost question stays in the FAQ.
- Wording of the loop and the "what this covers" lists is a proposal. Confirm it matches what is actually offered (monitoring, monthly changes).
