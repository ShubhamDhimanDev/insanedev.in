# 07. Sources

"Bias" notes who wrote the page and what they sell. All were read in December 2026. Dates are those shown on the page.

## Lead-generation and portfolio guides

| Source | Date | Bias / note |
|---|---|---|
| [Webflow: Freelance portfolio guide](https://webflow.com/blog/freelance-portfolio) | Mar 2026 | Website builder |
| [Webflow: How to build a freelance website that actually drives leads](https://webflow.com/blog/how-to-build-a-freelance-website-that-actually-drives-leads) | 2017 | Website builder. Old, and conversion-testing focused |
| [Twine: Best freelance developer portfolio examples](https://www.twine.net/blog/best-freelance-developer-portfolio-examples/) | Jul 2026 | Freelance marketplace |
| [HubSpot: Freelancer website examples](https://blog.hubspot.com/website/freelancer-website-examples) | Apr 2026 | Marketing software vendor |
| [Fueler: Freelancer portfolio that converts](https://fueler.io/blog/how-to-create-a-freelancer-portfolio-website-that-converts-clients) | Sep 2026 | Portfolio platform. Promotes itself throughout |
| [Millo: Landing page tactics for freelancers](https://millo.co/landing-page-tactics-freelancers-can-use-to-turn-portfolio-visitors-into-clients) | Apr 2026 | Affiliate and sponsored. Its statistics cite weak sources |
| [Dribbble: Portfolio templates that book more clients](https://dribbble.com/stories/2023/09/19/website-portfolio-templates-that-book-more-clients) | Sep 2023 | Sponsored by Bloom.io. 2.35% figure has no source |
| [Dev.to: Case studies that convert portfolio visitors](https://dev.to/alfred_p_c0ddb65b3df9fc36/how-to-write-case-studies-that-convert-portfolio-visitors-to-clients-2nkk) | Year not shown | Promotes a paid template. No stats |
| [David Walsh: 5 common developer portfolio mistakes](https://davidwalsh.name/?p=27160) | Jul 2020 | Sponsored by a theme vendor. Old |

## Example roundups

| Source | Date | Bias / note |
|---|---|---|
| [Elementor: Best web developer portfolio examples](https://elementor.com/blog/best-web-developer-portfolio-examples/) | Jun 2026 | Promotes Elementor. Name inconsistency for one entry |
| [Colorlib: 21 best developer portfolios](https://colorlib.com/wp/developer-portfolios/) | Dec 2026 | Sells templates, Squarespace affiliate |
| [freeCodeCamp: 13 freelance developer portfolios](https://www.freecodecamp.org/news/13-awesome-freelance-developer-portfolios/) | Jul 2021 | Old. Some sites may have changed |

## Design trend sources (from search results, snippets only)

| Source | Note |
|---|---|
| [Colorlib: Portfolio design trends](https://colorlib.com/wp/portfolio-design-trends/) | Template vendor |
| [Dev.to: Cyber-minimalist portfolio](https://dev.to/nexxacodeid/creating-a-cyber-minimalist-portfolio-less-is-more-motion-is-everything-2ihc) | Developer blog. Dark backgrounds, motion |
| [Dev.to: Web design trends for 2026, what developers need to care about](https://dev.to/webmix_studio_3a626e2219e/web-design-trends-for-2026-what-developers-actually-need-to-care-about-298c) | Developer blog |
| [Figma: Web design trends](https://www.figma.com/resource-library/web-design-trends/) | Design tool vendor |
| [Hostinger: Web design trends](https://www.hostinger.com/uk/tutorials/web-design-trends/) | Hosting vendor |

## Project sources (files 08-12)

| Source | Read | Note |
|---|---|---|
| Claude Design canvas "insanedev.in: Freelancer site concepts" (`https://claude.ai/artifact/EEvXR9Rz8CXXYkzoP48GSs`; the `#play-...` anchor did not match any flow, since the canvas defines none) | `canvas.json` and all 32 artboards (`.dc.html`), Dec 2026 | Written by the user. Only the Obsidian board was read in full; the other 31 were analyzed by script for fonts, hex colors and gradients, plus headlines. Colors are inline hex, so token roles are inferred |
| GitHub repo `ShubhamDhimanDev/pryon-technology` | Shallow clone (depth 1) of the default branch, Dec 2026 | The user's own project. Read: `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/*.md`, `app/page.tsx`, `app/layout.tsx`, `app/globals.css`, `app/api/enquiry/route.ts`, `app/llms.txt/route.ts`, `lib/site.ts`, `lib/server/leads.ts`, `mail.ts`, `rate-limit.ts`, `db/schema.sql`, `next.config.ts`, `proxy.ts`, `.env.example` (values redacted), and 16 components (`DeckDialog.tsx` only in part). Not read: the rest of `lib/server`, admin pages, blog components, OAuth/MCP code, images, git history |
| `.brand-guidelines/Pryon_Technologies_Brand_Guidelines.pdf` | Text extracted with `pdftotext` (14 pages), Dec 2026 | Page images were not viewed, so logo artwork and layout are not covered |
| Contrast figures in files 08, 11 and 12 | Calculated by me | WCAG 2.x relative-luminance formula from the hex values. The PDF's own ratios match my calculation |

## Not read

| Source | Why |
|---|---|
| Upwork: Web developer portfolio examples | HTTP 403 |
| Namecheap: Why freelancer websites fail | HTTP 403 |
| Other search results (Contra, Cake, Creative Bloq, Entrepreneur, Fiverr and others) | Appeared in search results only. Not opened |
