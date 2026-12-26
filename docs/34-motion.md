# 34. Page transitions and animation (2026-12-26)

The site already had motion (docs/19): blocks fade up as they scroll in, cards lift on hover, the journey line draws itself. This round asked what else is worth adding.

| Finding | Source | Decision |
|---|---|---|
| Page transitions work without a library: React's `<ViewTransition>` for in-app links | [Next.js guide](https://nextjs.org/docs/app/guides/view-transitions) | A 250 ms fade between public pages. The header stays still |
| Text that starts fully invisible is ignored when browsers time how fast a page shows (LCP) | [DebugBear](https://debugbear.com/blog/opacity-animation-poor-lcp) | Hero text now starts at 10% opacity, not 0 |
| Looping, heavy or needless animation distracts and slows a site. Motion helps when it explains or confirms something | [CXL](https://cxl.com/blog/animation-improve-user-experience/) (opinion, no data) | One new animation: the step-by-step line on /working-with-me, because those steps are a real sequence |
| Scroll-driven CSS animations run in all major browsers since Firefox 159 (27 October 2026) | [InfoQ](https://infoq.com/news/2026/12/firefox-159-scroll-animations) | Not needed now. The existing fade-ins already do the job |

Not added: an animation library, scroll hijacking, parallax, page wipes and animated cursors. No source I read showed that they bring more enquiries.

- Files: `components/PageTransition.tsx`, `components/page-transition.css`. Public pages only, not the admin panel.
- Moving between two blog pages does not fade when it is an in-app link, because both share one layout.
- The browser's Back button does not fade for in-app links. React skips it on purpose, to keep the scroll position.
- Visitors who ask for less motion get no transition.
