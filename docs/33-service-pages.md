# 33. Service pages and "Working with me" (2026-12-26)

Four pages that sell one thing each, so a buyer from search or from a pitch lands on the right words.

| Address | For |
|---|---|
| `/services/shopify-stores` | Shop owners |
| `/services/booking-and-ordering-websites` | Restaurants, trades, local services |
| `/services/saas-development` | Founders without a technical team |
| `/working-with-me` | Anyone about to start: how a project runs, step by step |

- **Words:** all in `lib/services.ts`. Project facts come from `WORK` and `CASE_STUDIES` in `lib/site.ts`.
- **Layout:** `components/ServicePage.tsx` (one template) and `components/WorkingWithMe.tsx`. The home page section is `components/Services.tsx`.
- **To add a service:** add an entry in `lib/services.ts` (also to `SERVICE_PAGES` and `SERVICES_BY_SLUG`) and a small `app/services/<slug>/page.tsx`. The home cards, footer, sitemap and llms.txt follow by themselves.
- `/services` has no page and redirects to the section on the home page.
- The enquiry form on a service page has its project type already ticked. The enquiry records which page it came from.
- The enquiry popup is not shown on these pages.

## Rules for the words

- No invented proof, and no "least risky" or "guaranteed".
- Never mention risk, fears or why someone might not hire Shubham (asked 2026-12-26). Build trust indirectly: show live work, state the price and process plainly, use specific details. Sources: [negated claims](https://cris.huji.ac.il/en/publications/i-am-not-guilty-vs-i-am-innocent-successful-negation-may-depend-o/), [what makes sites credible](https://www.nngroup.com/articles/communicating-trustworthiness/), [concrete language](https://knowledge.wharton.upenn.edu/article/how-language-boosts-customer-satisfaction/), [showing the process](https://ideas.repec.org/a/inm/ormnsc/v63y2017i6p1673-1695.html).
- Payment terms (Shubham, 2026-12-26): 30% to start, 40% midway, 30% at handover, or half and half. One constant, `PAYMENT`.
- Free bug fixes for 15 days after launch (Shubham, 2026-12-26). The home page FAQ and the "Launch fixes" plan say the same.
- Still to come from Shubham: a photo, starting prices, and client quotes with a person's name.
