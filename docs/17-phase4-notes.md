# 17. Phase 4 notes: SEO, motion, accessibility, security, launch switch

Built and checked 2026-12-17. The production build was made from a **copy** of the project (so it could not disturb your running dev server) and served on a spare port; the copy is deleted.

## 1. The launch switch

One build-time variable controls launch behaviour:

| `SITE_LIVE` | robots.txt | `<meta name="robots">` | `npm run build` |
|---|---|---|---|
| not set (default) | `Disallow: /` | `noindex, nofollow` | warns: "48 unfinished markers" |
| `true` | allows `/`, blocks `/api/`, lists the sitemap | `index, follow` | **fails** while any `[YOUR INPUT]` or `[VERIFY]` marker is left |

- The check is `scripts/check-content.mjs` (runs as `prebuild`). `npm run check:content` lists every marker with file and line. It ignores comments, `docs/`, and the dev-only `/kit` page.
- It is read at **build** time, because `robots.txt` and the metadata are prerendered. Change it, rebuild.
- So the site cannot be indexed, or built for launch, with placeholder copy in it.

## 2. SEO and sharing

| Item | File | Notes |
|---|---|---|
| Title, description, canonical, Open Graph, Twitter card | `app/layout.tsx` | Canonical `https://insanedev.in` (assumes this is the final domain) |
| Social image 1200x630 | `app/opengraph-image.tsx` | Graphite and lime card with the hero line. Uses the default sans font, not Bricolage (a custom font needs a font file loaded into the image generator) |
| Tab icon | `app/icon.tsx` | Lime dot on graphite. **I deleted the starter `app/favicon.ico`** (the Next.js default); it is in git history if you want it back |
| Structured data | `components/JsonLd.tsx` | `WebSite`, `Person` (with `sameAs` GitHub, LinkedIn, Pryon, and `worksFor` Pryon) and `ProfessionalService`. Built only from fixed facts, no placeholder text. `<` is escaped as the Next docs advise |
| `robots.txt`, `sitemap.xml` | `app/robots.ts`, `app/sitemap.ts` | One URL. No `lastModified` on purpose: `new Date()` during prerender conflicts with Cache Components |
| `llms.txt` | `app/llms.txt/route.ts` | Generated from site data; any entry that still has a marker (for example Smart Move's summary) is left out |
| 404 page | `app/not-found.tsx` | On brand; also what `/kit` returns in production |

Not done: FAQ structured data (the answers still contain placeholders, and Google now shows FAQ rich results for few sites), per-project pages, and a Twitter-specific image (Twitter falls back to the Open Graph image).

## 3. Security headers

Set in `next.config.ts` for every route, and `x-powered-by` is removed:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY` and `Content-Security-Policy: frame-ancestors 'none'` (only this one CSP directive, because a full nonce-based CSP would force every page to render dynamically; see [15](15-build-plan.md) section 1)
- `Permissions-Policy` with camera, microphone, geolocation and payment disabled
- `Strict-Transport-Security: max-age=31536000` (no `includeSubDomains`, so other subdomains such as a future `url.insanedev.in` are unaffected). It only has effect over HTTPS.

Verified on the production build. **Restart your dev server** to see them; config changes are not hot-reloaded.

## 4. Motion

- Each section's heading block and content fade up once when first scrolled into view (`components/Reveal.tsx`); the hero children rise in on load, staggered.
- It only happens when the visitor has **no** reduced-motion preference. The pre-paint script adds `motion-ok` to `<html>` in that case; without it, nothing is hidden and nothing animates. (Button and tile hover effects were already reduced-motion aware.)
- Safety nets: a CSS fallback reveals everything after 2.5 seconds if the observer never runs, and print styles show everything.
- Checked in Chrome: 14 reveal blocks, all revealed after scrolling, none at load below the fold. The "reduced motion" branch is verified by code and by a forced-flag screenshot, not by changing a real OS setting.

## 5. Accessibility check (axe-core 4, WCAG 2.0 to 2.2 A and AA plus best-practice rules)

| Theme | Violations | Incomplete |
|---|---|---|
| Dark | 0 | 1 (colour contrast on 18 decorative arrow and check glyphs that axe could not sample; they are `aria-hidden`, and by my calculation pass) |
| Light | 0 | the same 1 |

Also checked by script: one `h1`, one `main`, nav, header and footer landmarks; the skip link appears on focus and moves focus into `main`; FAQ items open and close; the mobile menu closes on link click or Escape; the form focuses its first invalid field and announces results in a live region.

**Not checked:** a real screen reader (NVDA, VoiceOver), keyboard-only use of the whole page by a person, Windows high-contrast mode, 200% text zoom, and touch devices. Axe finds roughly a third of issues; treat this as a baseline.

## 6. Production build

`next build` completes cleanly with Turbopack and Cache Components. All pages are static except `/api/enquiry`:

`/`, `/_not-found`, `/icon`, `/kit`, `/llms.txt`, `/opengraph-image`, `/robots.txt`, `/sitemap.xml` are prerendered; `/api/enquiry` is dynamic.

- The build first printed a Turbopack warning that the enquiry store's runtime path made it trace the whole project into the server bundle. Fixed with the documented `turbopackIgnore` comment in `lib/server/store.ts`; the rebuild is warning-free.
- `/kit` shows as prerendered but returns 404 at runtime in production (checked).
- **Not run:** Lighthouse or other Core Web Vitals measurements. Do this on the real host before launch (targets from [12](12-recommendations-for-insanedev.md): LCP under 2.5s, INP under 200ms, CLS under 0.1).

## 7. Before launch

1. Fill every marker (`npm run check:content`).
2. Set `SITE_LIVE=true`, the SMTP variables and an analytics variable in the build environment ([16](16-phase3-notes.md)).
3. Confirm the domain, the Pryon URL and the email address.
4. Deploy, then run Lighthouse and a screen-reader pass on the live site, and submit `sitemap.xml` to Search Console.
5. Decide the fate of the old insanedev.in content and any URLs that rank or have links.
