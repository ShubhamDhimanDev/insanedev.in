# 09. Canvas Research: Fonts and Type

Source: the same 32-board canvas as [08-canvas-palettes.md](08-canvas-palettes.md). Fonts are read from each board's Google Fonts `<link>` and its `font-family` declarations. Family roles (display vs body) come from which family is declared with a serif or sans fallback and from the board titles, so they are a close reading, not a spec.

## Inventory

32 distinct families across 32 boards. All are loaded from Google Fonts in the canvas.

| Kind | Families |
|---|---|
| **Sans, used alone** (one family for everything) | Manrope, Plus Jakarta Sans, Sora, Bricolage Grotesque, Outfit, Urbanist, Figtree, Red Hat Display, Instrument Sans, Lexend, Schibsted Grotesk |
| **Sans + mono** | Geist + Geist Mono, Archivo + JetBrains Mono, Space Grotesk + JetBrains Mono, IBM Plex Sans + IBM Plex Mono, Inter Tight + Fragment Mono |
| **Serif display + sans body** | Instrument Serif + Inter, Fraunces + DM Sans, Playfair Display + Albert Sans, Cormorant Garamond + Jost, Newsreader + Public Sans |
| **Display sans + body sans** | Syne + Hanken Grotesk |

Most reused: **Urbanist** (4 boards: 14, 23, 28, 31), **Figtree** (4: 15, 24, 27, 32), **Instrument Sans** (3: 18, 26, 29), **Red Hat Display** (3: 16, 25, 30). Everything else appears once, except JetBrains Mono (2).

## Every board

| # | Board | Fonts | Style |
|---|---|---|---|
| 1 | Obsidian | Geist, Geist Mono | Neutral grotesque + mono labels |
| 2 | Ivory Editorial | Instrument Serif, Inter | Serif display, sans body |
| 3 | Swiss Signal | Archivo, JetBrains Mono | Grotesque + mono |
| 4 | Terminal Teal | Space Grotesk, JetBrains Mono | Techy grotesque + mono |
| 5 | Aurora Light | Manrope | Single sans |
| 6 | Emerald & Brass | Fraunces, DM Sans | Soft serif display, sans body |
| 7 | Sage | Plus Jakarta Sans | Single sans |
| 8 | Midnight Blue | **Sora** | Single sans (the Pryon brand font) |
| 9 | Graphite & Lime | Bricolage Grotesque | Single quirky grotesque |
| 10 | Blush & Plum | Playfair Display, Albert Sans | High-contrast serif, sans body |
| 11 | Arctic | IBM Plex Sans, IBM Plex Mono | Engineered sans + mono |
| 12 | Ember Noir | Syne, Hanken Grotesk | Wide display sans, clean body |
| 13 | Sunset Ribbon | Outfit | Geometric sans |
| 14 | Borealis | Urbanist | Geometric sans |
| 15 | Orchid Haze | Figtree | Friendly sans |
| 16 | Citrus Burst | Red Hat Display | Geometric sans |
| 17 | Rosé Metallic | Cormorant Garamond, Jost | Refined serif, geometric sans |
| 18 | Glacier Iridescent | Instrument Sans | Single sans |
| 19 | Jade & Gold | Lexend | Single sans |
| 20 | Copper Patina | Newsreader, Public Sans | Text serif, civic sans |
| 21 | Neon Spectrum | Schibsted Grotesk | Single grotesque |
| 22 | Prism | Inter Tight, Fragment Mono | Tight sans + mono |
| 23 | Cobalt Sky | Urbanist | Geometric sans |
| 24 | Meadow | Figtree | Friendly sans |
| 25 | Raspberry | Red Hat Display | Geometric sans |
| 26 | Platinum | Instrument Sans | Single sans |
| 27 | Mocha Honey | Figtree | Friendly sans |
| 28 | Indigo Ink | Urbanist | Geometric sans |
| 29 | Sage Mist | Instrument Sans | Single sans |
| 30 | Denim Cream | Red Hat Display | Geometric sans |
| 31 | Blush Rose Gold | Urbanist | Geometric sans |
| 32 | Forest Moss | Figtree | Friendly sans |

## How the boards use type (Obsidian, the full reference board)

Obsidian (board 1) is the only board I read in full. The other boards were only scanned for fonts, colors and headlines.

| Role | Treatment |
|---|---|
| Hero headline | `clamp(42px, 7.2vw, 92px)`, weight 600, line-height 1.02, letter-spacing -0.045em, white-to-grey vertical gradient |
| Section headline | `clamp(32px, 4.4vw, 52px)`, weight 600, line-height 1.08, letter-spacing -0.035em |
| Contact headline | `clamp(34px, 4.6vw, 56px)`, weight 600, letter-spacing -0.04em |
| Card title | 23-26px, weight 600, letter-spacing -0.02em |
| Body | 15-19px, line-height 1.55-1.6, muted color |
| Labels, eyebrows, stats captions | **Geist Mono**, 12px, uppercase, letter-spacing 0.12em |
| Nav and buttons | 14-15px, weight 500, buttons are pill-shaped, 40-54px tall |
| Big stats | 38px, weight 600, letter-spacing -0.03em |

Takeaways:
- In Obsidian, display weights are 600, not 700-800. Headlines are tightened with negative tracking (-0.035 to -0.045em) and a line-height just above 1. I did not check the other boards' weights.
- The mono face carries all the "metadata" text (eyebrows, numbering like `01 / SAAS`, status like `● LIVE`, stat captions). It gives a developer signal without putting code on screen.
- Fluid sizes use `clamp()` with a vw middle, so there are no breakpoints for type.

## Reading the pairings

- **Serif display + sans body** (Ivory, Emerald, Plum, Rosé, Patina) is the editorial, "considered craft" signal. It suits a premium solo practice but reads less "engineering".
- **Sans + mono** (Obsidian, Swiss, Terminal, Arctic, Prism) is the clearest "developer" signal and is the safest for a software freelancer.
- **Single geometric sans** (Urbanist, Figtree, Red Hat Display, Instrument Sans) is the cleanest and cheapest to load, and works for any palette. It was the default for the 10 light two-tone boards (23-32) and for several gradient boards.
- **Quirky display faces** (Bricolage Grotesque, Syne) add personality but cost readability at small sizes and are the hardest to pair.

## Notes on specific families (general knowledge, not from the canvas)

| Family | Note |
|---|---|
| Geist, Geist Mono | Neutral grotesque and its mono, designed by Vercel for developer-facing UI |
| Sora | The Pryon brand typeface ([11-pryon-brand-and-design-system.md](11-pryon-brand-and-design-system.md)) |
| Inter, Inter Tight | The most common UI sans; Inter Tight has tighter spacing for large headings |
| JetBrains Mono, IBM Plex Mono, Fragment Mono, Geist Mono | Mono options. Pick one and use it for labels only |
| Instrument Serif, Fraunces, Playfair Display, Cormorant Garamond, Newsreader | Serif display options. Instrument Serif has only a regular and an italic style, and Cormorant is delicate at small sizes, so use both at large sizes |
| Lexend | Designed for reading proficiency, wide letter shapes |
| Urbanist, Figtree, Red Hat Display, Outfit, Manrope, Plus Jakarta Sans, DM Sans, Instrument Sans | Variable-weight sans families that load as one file |

## Implementation notes

- Pryon loads its font with `next/font/google` (`Sora`, variable `--font-sora`, `display: "swap"`, weights 400-800) in `app/layout.tsx`. Self-hosting through `next/font` avoids a request to Google at runtime and prevents layout shift. Use the same approach for `insanedev.in`.
- Load as few weights as the design needs. A variable family is one file regardless of weight range; fixed-weight families add one file per weight.
- Two families (sans + mono) is the practical ceiling for a fast portfolio. A third (serif display) is only worth it if serif is the whole concept.
- Check [AGENTS.md](../AGENTS.md): this project uses a Next.js version with breaking changes. Read the font guide in `node_modules/next/dist/docs/` before wiring `next/font`.
