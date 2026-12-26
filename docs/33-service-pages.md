# 33. Service pages and "Working with me" (2026-12-26)

Four pages that sell one thing each, so a buyer from search or from a pitch lands on the right words.

| Address | For |
|---|---|
| `/services/shopify-stores` | Shop owners |
| `/services/booking-and-ordering-websites` | Restaurants, trades, local services |
| `/services/saas-development` | Founders without a technical team |
| `/working-with-me` | Anyone deciding whether to trust one freelancer |

- **Words:** all in `lib/services.ts`. Project facts come from `WORK` and `CASE_STUDIES` in `lib/site.ts`.
- **Layout:** `components/ServicePage.tsx` (one template) and `components/WorkingWithMe.tsx`. The home page section is `components/Services.tsx`.
- **To add a service:** add an entry in `lib/services.ts` (also to `SERVICE_PAGES` and `SERVICES_BY_SLUG`) and a small `app/services/<slug>/page.tsx`. The home cards, footer, sitemap and llms.txt follow by themselves.
- `/services` has no page and redirects to the section on the home page.
- The enquiry form on a service page has its project type already ticked. The enquiry records which page it came from.
- The enquiry popup is not shown on these pages.

## Rules for the words

- No invented proof, and no "least risky" or "guaranteed". Name the fear, say what is done about it, say how to check it.
- Payment terms (Shubham, 2026-12-26): 30% to start, 40% midway, 30% at handover, or half and half. One constant, `PAYMENT`.
- Free bug fixes for 15 days after launch (Shubham, 2026-12-26). The home page FAQ and the "Launch fixes" plan say the same.
- Still to come from Shubham: a photo, starting prices, and client quotes with a person's name.
