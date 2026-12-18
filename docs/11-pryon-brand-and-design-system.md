# 11. Pryon Brand and Design System

Extracted from `.brand-guidelines/Pryon_Technologies_Brand_Guidelines.pdf` (14 pages, text extracted with `pdftotext`; I did not view the page images, so logo artwork is not covered) and from `app/globals.css`, `app/layout.tsx` and the components. Contrast ratios in the PDF match my own calculations from the hex values.

## Brand idea

- **Idea:** "Technology with purpose." Technology / MarkTech: technology applied to marketing, growth and everyday operations.
- **Tagline:** Technology That Moves Business Forward.
- **Support line:** Build smarter. Market better. Scale faster.
- **Personality:** Clean, corporate, tech-forward, scalable. "Spacious before it feels colourful." Guiding rule: corporate first, technological second, energetic only where emphasis is needed.
- **Pillars:** Technology, Growth, Automation, Business solutions.
- **Voice:** Clear, intelligent, practical. Say what you do in plain words; one idea per sentence; be specific about outcomes; lead with the business problem, not the buzzword. Do: "We build technology that helps businesses operate, market and scale better." Avoid: "We provide innovative, cutting-edge, next-generation solutions."

## Color

| Role | Name | Hex | RGB | Use |
|---|---|---|---|---|
| Primary | Deep Navy | `#0B1F3A` | 11, 31, 58 | Trust, wordmark, headlines |
| | Royal Blue | `#0757B8` | 7, 87, 184 | Technology, action |
| | Deep Teal | `#0799A5` | 7, 153, 165 | Innovation, systems |
| | Mint | `#55D6A6` | 85, 214, 166 | Growth, positive |
| Optional | Premium Green | `#35C6A0` | 53, 198, 160 | Mature accent |
| Secondary | Slate | `#536273` | 83, 98, 115 | Secondary information |
| Foundation | White | `#FFFFFF` | 255, 255, 255 | Space |

Added in code (`app/globals.css`), not in the PDF palette: `mist` `#F4F7FA` (flat tiles), `line` `#E2E8EF` (hairlines).

**Signature gradient:** `#0757B8` > `#0799A5` > `#55D6A6` (100deg in code). Use it as a recognisable accent on the P symbol, hero graphics, data visuals and selected CTAs. "Do not turn every component into a gradient."

**Balance:** about 60% neutral space, 25% navy, 10% blue/teal, 5% mint/green.

### Accessible pairings (WCAG 2.x, from the PDF; verified)

| Pair | Ratio | Verdict |
|---|---|---|
| White on Navy | 16.5:1 | AAA |
| White on Blue | 6.9:1 | AA |
| White on Slate | 6.3:1 | AA |
| Navy on Mint | 9.1:1 | AAA |
| Navy on Green | 7.7:1 | AAA |
| **White on Teal** | **3.4:1** | **Large text only** |

My additional checks: Slate on `mist` 5.8:1, Blue on `mist` 6.4:1, Blue on white 6.85:1, **Teal on white 3.4:1 (fails for body text)**, Mint on Navy 9.1:1. White at 75% opacity over Navy is about 9.8:1 and at 60% about 6.6:1, so the `text-white/75` and `/60` used on navy sections pass AA.

Rules in the guide: avoid white text on Mint or Premium Green (use Navy); use white on Teal only for large type, buttons and labels; use Navy for headlines, Slate for secondary text, Blue for actions, Teal for systems and innovation cues.

## Typography

**Typeface: Sora** (geometric, precise; free on Google Fonts). One family for everything.

| Level | Weight | Use | Size (guide) |
|---|---|---|---|
| H1 | ExtraBold 800 | Hero statements | 34-56px |
| H2 | Bold 700 | Section headings | 24-36px |
| H3 | SemiBold 600 | Subsections, cards | 18-24px |
| Body | Regular 400 | Reading copy | 16-18px |
| UI | Medium 500 | Buttons, nav, labels | 13-16px |

Weights loaded in code: 400, 500, 600, 700, 800. The logo wordmark is vector artwork and must never be retyped; Sora ExtraBold is only its closest working reference, and TECHNOLOGIES uses a lighter weight with wide tracking.

### Where the code deliberately differs from the guide

The redesign plan flags this as needing approval ("Brand guide deviation"): the guide sets H1 at 800 weight, 34-56px; the site uses larger and lighter type.

| Token | Guide | Code (`globals.css`) |
|---|---|---|
| Hero headline (`.display`) | 800, 34-56px | `clamp(2.75rem, 6.4vw, 5.5rem)` (44-88px), weight 700, line-height 1.04, tracking -0.035em |
| Section headline (`.headline`) | 700, 24-36px | `clamp(2.125rem, 4.4vw, 4rem)` (34-64px), weight 600, line-height 1.1, tracking -0.03em |
| Compact headline (`.headline-sm`) | n/a | `clamp(2rem, 3vw, 2.75rem)`, weight 600 |
| Eyebrow | n/a (plan: blue uppercase before) | 17px, weight 600, slate, sentence case |
| Lede | 16-18px body | `clamp(1.125rem, 1.45vw, 1.3125rem)` (18-21px), line-height 1.55, slate |

Headline sizes the plan measured on other sites: Apple 56px/600, Linear 72px/510, Stripe 56px/300, Vercel 64px/400, Raycast 64px/600.

## Layout and spacing

- 12-column desktop grid. Spacing scale 8 / 16 / 24 / 32 / 48 / 64 / 80 / 96px. Larger vertical spacing between major sections, 24-32px internal card padding.
- Code: container `max-w-7xl` with 20 / 32 / 40px side padding; section padding 5rem (80px) mobile and 7rem (112px) desktop; tile radius `1.75rem` (28px); pill buttons; 12px form fields.
- Surfaces: flat `mist` tiles with hairlines and no default shadow. Navy used for three "chapters" (statement, work, contact).

## UI language

- **Primary CTA:** gradient pill, label "START A PROJECT" in the guide's example. In code the gradient button is reserved for the hero and the final contact CTA; the rest use solid navy (or white on navy sections).
- **Secondary:** outlined in Navy (the code uses a blue text link with a chevron).
- **Button behavior:** on hover an arrow chip grows to fill the pill and a second arrow slides in (`Buttons.tsx`), 500ms with the site's soft ease.
- **Icons:** one family, 1.5-2px stroke (`lucide-react`, `strokeWidth` 1.75).
- **Focus:** 2px blue outline with 3px offset; mint on navy sections.

## Motion

- Easing `cubic-bezier(0.22, 1, 0.36, 1)` (named `EASE` in JS and `--ease-out-soft` in CSS).
- Reveal: fade + 20px rise, 0.7s, once. Clip-path reveal with a slight zoom for images, 1s.
- Hero text rises line by line using plain CSS so it starts before hydration.
- No infinite loops except the partner marquee, which is mobile-only, slow, pauses on hover and focus, and is off for reduced motion.
- Every pinned or scroll-linked effect has a stacked fallback under 1024px and with reduced motion.

## Visual language

- Photography: real teams, founders, operators, modern workplaces; digital products and dashboards; business outcomes, not generic "futuristic" stock.
- Graphics: geometric systems, connected nodes, digital grids; abstract data patterns only when they support the message; soft gradients and precise line work.
- **Avoid:** neon overload, heavy 3D, excessive glassmorphism, childish illustrations, crowded dashboards, decorative effects without a business purpose.

## Logo rules

Three versions: Primary (P + PRYON + TECHNOLOGIES), Compact (P + PRYON), Symbol (P only, for favicon, app icon and avatar). Clear space 0.5X minimum, 1X preferred (X = height of the P). Full-colour on white or light neutral; reversed (white type, gradient P) on navy. Never stretch, rotate, add shadows or outlines, change the P construction, or place over busy imagery without protection. Always use the supplied files.

## Applications

Website flow in the guide: Hero > Trust > Solutions > Proof > Process > CTA. Social: one idea per post, large headline, generous white space. Presentation: navy/white cover, Sora hierarchy, controlled accents. Dark mode: Navy + white type + controlled gradient.

The guide ends with a note to complete trademark, company-name and domain clearance before public launch.

## Design tokens as implemented

```css
@theme inline {
  --color-navy: #0b1f3a;
  --color-blue: #0757b8;
  --color-teal: #0799a5;
  --color-mint: #55d6a6;
  --color-green: #35c6a0;
  --color-slate: #536273;
  --color-mist: #f4f7fa;
  --color-line: #e2e8ef;
  --radius-tile: 1.75rem;
  --font-sans: var(--font-sora), ui-sans-serif, system-ui, sans-serif;
}
:root {
  --gradient-brand: linear-gradient(100deg, #0757b8 0%, #0799a5 62%, #55d6a6 100%);
  --ease-out-soft: cubic-bezier(0.22, 1, 0.36, 1);
}
```

Tailwind 4 reads these as utilities (`bg-navy`, `text-slate`, `rounded-tile`, `bg-(image:--gradient-brand)`). The theme color in `viewport` is `#0b1f3a`.

## How it compares with the canvas palettes

| | Pryon | Canvas boards (08) |
|---|---|---|
| Mode | Light page with navy chapters | 13 dark, 19 light |
| Accent count | Blue (action), teal (systems), mint (positive) on a gradient | One accent family per board |
| Text | Navy `#0B1F3A` on white | Tinted ink on tinted off-white |
| Type | Sora only | 21 of 32 boards use a single sans family; Sora appears on board 8 (Midnight) |
| Corporate vs personal | Corporate: spacious, restrained | Personal: more expressive options |

The closest canvas relatives to Pryon are **8 Midnight Blue** (same Sora, navy `#0A1428`, ice-blue accent) and **23 Cobalt Sky** (navy > cobalt > sky on a `#F4F8FF` background).
