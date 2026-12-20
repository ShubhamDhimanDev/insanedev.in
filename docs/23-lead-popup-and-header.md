# Lead popup, header and mobile menu

## Lead popup
- `components/LeadPopup.tsx` (server) reads the `popup` and `booking` settings and renders `LeadPopupClient.tsx`. It is placed on the home page and in the blog layout.
- Words, delay and on/off: admin **Lead popup** (`/admin/popup`) or Claude's `get_lead_popup` / `set_lead_popup`. Stored in the `settings` table under `popup` (defaults in `lib/settings-types.ts`).
- Opens `delaySeconds` after landing (minimum 1 second). Changed 2026-12-21: it opens on every visit to the home page only (not blog, privacy or terms), for new and returning visitors, with no "seen recently" memory and no wait for the cookie banner. It only waits (re-checking every 5 seconds) while the visitor is typing in a field.
- It posts to the same `/api/enquiry` as the Contact form, so leads, email notices, rate limits and the honeypot all behave the same. Funnel events carry `from=popup`; `popup_open` and `popup_close` (with `how`) are also tracked.
- Desktop: centred card. Phones: bottom sheet. Native `<dialog>`, so Escape, focus trapping and the backdrop come from the browser.
- Search engines can penalise full-screen popups that appear straight after a search click. The delay, the dismiss button and the bottom-sheet size on phones keep it mild; turn the delay up or switch it off if rankings are a worry.

## Header
- One header (`components/Nav.tsx` + `MobileMenu.tsx`) on the home page, the blog and the 404 page. The bar is `max-w-7xl` so the links, "Book a call" and "Start a project" fit on one line.
- 1280px and up: links, theme toggle, Book a call, Start a project. 1024 to 1279px: no Book a call button (it is in the hero, footer and menu). Below 1024px: the menu button.

## Full-screen mobile menu
- Portalled to `<body>`; circular reveal from the menu button (`clip-path`), links slide up one after another, hairlines draw in, burger icon morphs to an X.
- Closes on Escape, a link click, or when the window grows past 1024px. Focus stays inside while it is open; the page does not scroll behind it.
- `prefers-reduced-motion`: a plain fade.
