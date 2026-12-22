# Visitor details (country, browser, OS, source) and legal pages

Added 2026-12-20. Extends [18-tracking.md](18-tracking.md).

## What is now recorded per visit

| Field | Example | How |
|---|---|---|
| `device` | mobile, tablet, desktop | `lib/server/ua.ts` `deviceFromUa` (bots are dropped, not stored) |
| `browser` | Chrome, Safari, Edge, Samsung Internet, LinkedIn app | `browserFromUa`, family only, never a version |
| `os` | Windows, macOS, iOS, Android, Linux, ChromeOS | `osFromUa`, family only |
| `country` | IN, US | `lib/server/geo.ts` `countryOf`; never the IP |
| source group | Search, Social, AI assistants, Messages & email, Other sites, Direct | worked out when reading, from the stored `ref` and `utm_source` (`lib/server/sources.ts`) |

**The IP address is never stored.** It is read from `X-Forwarded-For`, used for the visitor id hash, the rate limit and the country lookup, then dropped.

### Country: free, no third-party service
1. If the host or CDN sends a country header (`cf-ipcountry`, `x-vercel-ip-country`, `cloudfront-viewer-country`, ...), that is used.
2. Otherwise the IP is looked up in a local database file, `@ip-location-db/geo-whois-asn-country-mmdb` (CC0 public domain, no attribution needed, 7.8 MB inside `node_modules`), through the MIT `maxmind` reader. No account, no API, no cost.
3. Private and reserved addresses (192.168.x.x, 10.x.x.x, 127.x.x.x, fe80::, ...) are skipped before the lookup, because the database would answer wrongly for them.

Limits to know: country is a best guess. A VPN, a company network or a CDN address (for example 1.1.1.1 shows Australia) gives another country. Browser and OS are only as good as the browser's own User-Agent; iPads that ask for the desktop site count as Mac. If the database file is missing the site keeps working and the country is just empty. Hostinger/Nginx must pass `X-Forwarded-For`, otherwise every visitor looks like the proxy's address and the country is empty.

Updating the country database: `npm update @ip-location-db/geo-whois-asn-country-mmdb` now and then (it is rebuilt monthly upstream).

### Existing databases
`events` gained three columns. `ready()` in `lib/server/db.ts` adds missing ones (`COLUMN_ADDITIONS` in `schema.ts`) the first time the app touches the database. Checked on MariaDB 11 and MySQL 8.4 with an old-format table. Old rows show as "Unknown" for browser, system and country.

### Retention
Analytics events are kept forever (no more 400-day prune). Leads, comments and emails are kept until the person asks for deletion; the Privacy Policy says so. To delete someone’s data for good, see "When someone asks you to delete their data" in [31](31-trash.md).

## Admin and Claude
Analytics page: Traffic sources, Countries, Devices (now with tablet), Browsers, Operating systems. The MCP `get_analytics` returns the same: `sources`, `countries`, `browsers`, `systems`.

## Legal pages
- Public: `/privacy` and `/terms` (route group `app/(legal)`, header and footer but no popup), in the sitemap, linked from the footer, the enquiry form, the lead popup and the comment form.
- Text: suggested Markdown in `lib/legal-defaults.ts`, written for an individual freelancer in India (GDPR and DPDP rights, governing law India). If you have saved no text of your own the suggested text is shown. Setting stored text to nothing (or to exactly the suggested text) goes back to it.
- Edit: admin **Legal pages** (Settings group), or Claude with `get_legal_page` / `set_legal_page`. Saving a change sets the "last updated" date to today.
- Settings section `legal` in the `settings` table: `privacy`, `terms`, `privacyUpdated`, `termsUpdated`.

### Things the owner should check
- The suggested text is not legal advice. It says: an AI assistant (Claude) may help process enquiries; the host is Hostinger; data may be stored outside India; code snippets in posts are free to reuse; governing law is India (add a city if wanted). Change anything that is not true for you.
- If you add a third-party script (analytics, chat widget, ads) or collect new data, update the Privacy Policy first, and a cookie banner may then be needed.
