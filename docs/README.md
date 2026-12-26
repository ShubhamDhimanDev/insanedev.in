# Portfolio Research: insanedev.in

Research on freelancer and developer portfolios (what generates leads, what looks premium, what content is needed), plus research on the project's own design canvas and the Pryon Technologies site. Compiled December 2026.

## Files

### Part A: Freelancer portfolio research (web)

| File | What it covers |
|---|---|
| [01-research-summary.md](01-research-summary.md) | Method, evidence quality, the two portfolio archetypes, key conclusions |
| [02-lead-generation-playbook.md](02-lead-generation-playbook.md) | Tactics that turn visitors into inquiries: hero, CTA, forms, proof, pricing |
| [03-premium-design-guide.md](03-premium-design-guide.md) | What reads as premium in 2026: typography, color, motion, layout |
| [04-content-checklist.md](04-content-checklist.md) | Every section the site needs, with a case study template and copy formulas |
| [05-reference-sites.md](05-reference-sites.md) | Named portfolios worth studying, and why |
| [06-mistakes-and-gaps.md](06-mistakes-and-gaps.md) | Common mistakes, research gaps and open decisions |

### Part B: Palette, fonts and the Pryon site

| File | What it covers |
|---|---|
| [08-canvas-palettes.md](08-canvas-palettes.md) | All 32 palettes from the design canvas: exact hex values, gradients, calculated contrast, patterns |
| [09-canvas-fonts.md](09-canvas-fonts.md) | The 32 font families and pairings from the canvas, the type scale of the main board, loading notes |
| [10-pryon-technology-analysis.md](10-pryon-technology-analysis.md) | Analysis of the `pryon-technology` repo: stack, page structure, lead mechanics, content, strengths, gaps |
| [11-pryon-brand-and-design-system.md](11-pryon-brand-and-design-system.md) | Pryon's brand guide and implemented tokens: colors, Sora type scale, spacing, motion, contrast |
| [12-recommendations-for-insanedev.md](12-recommendations-for-insanedev.md) | Proposals: palette shortlist, type, page structure, what to reuse from Pryon, decisions for you (palette and type now superseded by 13) |
| [13-graphite-lime-theme.md](13-graphite-lime-theme.md) | **Chosen theme:** Graphite & Lime dark tokens, derived light tokens, contrast, lime usage rules, type, theme-toggle behaviour |
| [14-copy-draft.md](14-copy-draft.md) | **Copy draft:** every homepage section in your voice, SaaS-first, with `[YOUR INPUT]` / `[VERIFY]` markers and a list of what I need from you |
| [15-build-plan.md](15-build-plan.md) | **Build plan:** what the installed Next.js docs change, structure, phases, form, analytics, SEO, deployment, risks |
| [16-phase3-notes.md](16-phase3-notes.md) | **Phase 3:** enquiry endpoint, SMTP and storage config, analytics events, Pryon cross-link wording, what is tested and what is open |
| [17-phase4-notes.md](17-phase4-notes.md) | **Phase 4:** the `SITE_LIVE` launch switch, SEO and sharing files, security headers, motion, accessibility results, production build, pre-launch checklist |
| [18-tracking.md](18-tracking.md) | **Built-in tracking:** what is recorded, file format for the future admin panel and MCP, privacy, limits |

### Reference

| File | What it covers |
|---|---|
| [07-sources.md](07-sources.md) | All sources, with date and bias notes |
| [19-problem-first-redesign.md](19-problem-first-redesign.md) | Research on real freelancer sites, motion ideas from freefrontend, and what the problem-first redesign changed |

## TL;DR

1. **Build a lead-gen structure in a showpiece-quality shell.** Showpiece sites (Bruno Simon, Josh Comeau) win credibility; lead-gen sites (Sam Underwood, Tim Van Wolfswinkel) win clients. Do both.
2. **The hero must answer in about 5 seconds:** what you do, for whom, proof you're good, and how to start.
3. **Pick a niche.** Specialists convert better than generalists, and a focused services section filters out wrong-fit inquiries.
4. **3-5 real case studies** (outcome, challenge, role, result) beat ten screenshots.
5. **One primary CTA** with specific wording, repeated through the page, and a **qualifying form**.
6. **Premium means** a distinctive typeface, a high-contrast theme with one accent, restrained motion, and plenty of whitespace.
7. **The canvas has 32 looks for one draft site** (13 dark, 19 light, 32 font families). Obsidian (Geist + Geist Mono, violet `#8B7BFF` on `#07080A`) is the entry board with the full copy. Every board's body text passes WCAG AA; the weak spots are some accents used as small text.
8. **Pryon is a strong model for the plumbing** (typed site data, safe enquiry API, a11y and reduced-motion fallbacks, documented decisions), but a solo site should be lighter, first-person, skip the timed popup, and add a real testimonial.
9. **Decided (2026-12-17):** Graphite & Lime (Bricolage Grotesque, lime `#C6F432` on graphite `#111214`) is the main theme, with a light version, a three-state toggle (system, light, dark) and device detection. Niche: SaaS / multi-tenant platforms. Audience: mixed. Cross-link with Pryon. See [13](13-graphite-lime-theme.md).
10. **No source has verified conversion data.** Treat the research as consistent best practice and measure on the real site.

## Caveats

- Almost all web sources are vendor blogs. Advice agrees across sources, but nobody published controlled studies of freelancer portfolio conversion. See [06-mistakes-and-gaps.md](06-mistakes-and-gaps.md).
- The canvas palette roles (text, muted, accent) are inferred from usage, since the boards use inline hex values. See [08-canvas-palettes.md](08-canvas-palettes.md).
- The Pryon analysis comes from reading the code, docs and brand PDF text. I did not run the site, view it in a browser, or read the git history.
- File 12 contains proposals, not findings. File 13's light theme is derived by me and not yet seen in a browser.

## Project note

`AGENTS.md` says this project uses a Next.js version with breaking changes. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code from these docs.
- [20 Admin panel and MCP](20-admin-and-mcp.md)
- [26 Visitor details and legal pages](26-visitor-details-and-legal-pages.md)
- [27 Auto-deploy to the VPS](27-auto-deploy.md)
- [28 Image prompts](28-image-prompts.md)
- [29 Tasks](29-tasks.md)
- [30 Backups](30-backups.md)
- [31 Trash and soft delete](31-trash.md)
- [32 Image files on disk](32-image-files.md)
- [33 Service pages](33-service-pages.md)
- [34 Page transitions and animation](34-motion.md)
