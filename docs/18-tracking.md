# 18. Built-in tracking (2026-12-18)

No third-party script and no server setup. The browser sends small events to the site's own `/api/track`, which stores them in the database (`events` table). The admin **Analytics** page and Claude's `get_analytics` tool read them (added 2026-12-20).

## What is recorded

| Event | When | Props |
|---|---|---|
| `pageview` | once per page load | `ref` (referring site's host only), `utm_source`, `utm_medium`, `utm_campaign` |
| `section_view` | first time a section crosses the middle of the screen | `section` (`top`, `services`, `work`, `process`, `pricing`, `faq`, `about`, `contact`) |
| `cta_click`, `see_work_click`, `project_click`, `email_click`, `pricing_click`, `social_click`, `theme_toggle` | clicks on elements with `data-track` | `where`, `label`, `mode` |
| `form_start`, `form_submit`, `form_success`, `form_error` | enquiry form | `kind` on errors |

To track a new click, add `data-track="name"` (and optionally `data-track-where`, `data-track-label`) to the element. Nothing else is needed.

## Where it is stored

The `events` table in MySQL/MariaDB (columns `ts`, `event`, `path`, `vid`, `device`, `browser`, `os`, `country`, `props`), so a redeploy never loses it. Events are kept with no time limit (they are anonymous). The three newest columns are added automatically to an existing table (`COLUMN_ADDITIONS` in `lib/server/schema.ts`, run by `ready()`). Without a database configured, events fall back to `${ENQUIRY_STORE_DIR || ".data"}/events.jsonl` (nothing reads that file). Fields: `ts` (UTC), `event`, `path`, `vid` (anonymous visitor id), `device` (mobile, tablet, desktop), `browser` and `os` (family names only, no versions), `country` (two letters, may be empty), `props` (optional).

**Admin:** Analytics (sidebar) shows page views and visitors per day, top pages, blog posts ranked by views, referrers, campaign tags, devices, how far down the home page people scroll, button clicks and the enquiry-form funnel, for Today / 7 / 30 / 90 days, 1 year or your own dates (up to 366 days). "Visitors" counts a returning person once per day because `vid` changes daily.

**Filters** (added 2026-12-22): page (one address, all blog posts or all case studies), source, country, device, browser and system. Choose them in the bar at the top, or click a row in a card; they combine, and the address keeps them, so a view can be bookmarked. `get_analytics` takes the same filters. Shared rules: `lib/analytics-filter.ts`. The country, device, browser and system are saved with every event. The source is saved only with page views and is empty after a reload, so a visitor's whole day is credited to the site or `utm_source` they came with; the Traffic sources and Referring sites cards count page views the same way.

**Daily summary** (added 2026-12-22): table `event_days` keeps the counts of each finished UTC day, so the Analytics page and the Dashboard do not count every event again on each visit. A day is added the first time someone looks at it after it is over (10 minutes after midnight UTC). Today, and any view with a filter, is still counted from `events`. The summary is only a copy: if you delete or change rows in `events` by hand, run `DELETE FROM event_days` too and it is made again.

Questions the Analytics page answers: visitors per day (count distinct `vid` per day), top referrers, which sections people reach, how many reach `contact`, `form_start` to `form_success` conversion, which project cards get clicked.

## Privacy

- No cookies and no IP or full browser string stored. (The site uses localStorage for two unrelated things: the theme, and the lead popup "seen" flag. Neither is sent anywhere.) The visit counter itself does not use storage.
- `vid` is a hash of IP + browser + a random salt that changes every UTC day. Today's salt is kept in the `event_salts` table, so a restart or deploy does not count one person twice, and older salts are deleted at the first visit of a new day. After that the id cannot be linked across days or worked back to an IP.
- Do Not Track and Global Privacy Control are respected (nothing is sent).
- Crawlers (bot user agents) are not counted.
- Event props are limited to 6 short values; never put names, emails or message text in them.

## Safeguards on the endpoint

Same-origin only (403 otherwise), 2 KB body limit (413), 120 events per minute per IP (429), event names limited to `a-z 0-9 _` (400), path must start with `/` (400). It always answers with an empty body (204 on success), so it does not help an attacker.

## Local development

Browsing on localhost is **not recorded**; events are only logged in the console as `[track]`. To record locally for testing, run `localStorage.setItem("track-local", "1")` in the browser console, and remove it afterwards.

## Tested (2026-12-18)

- Endpoint with curl: valid 204; no origin 403; foreign origin 403; bad event name 400; bad path 400; bad JSON 400; oversized 413; bot 204 and not stored; GET 405; 121st request in a minute 429; invalid props dropped.
- Browser: one pageview, all 8 `section_view` events including the tall Work section, and click events arrived in the file. Test data was deleted.

## Limits to know

- A single Node process: the rate limit lives in memory (fine for the one VPS).
- Events are never pruned (decision of 2026-12-20: keep analytics forever). Each row is a few hundred bytes, so even 100,000 visits a month is only tens of MB a year; delete old rows by hand if it ever matters (and see "Daily summary" above). Events recorded before 2026-12-20 lived in `events.jsonl` and are not imported.
- Not run: behaviour behind the real Nginx proxy (it must pass `X-Forwarded-For`, `Host` and `Origin` through).
