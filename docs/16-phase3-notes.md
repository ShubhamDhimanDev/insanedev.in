# 16. Phase 3 notes: enquiry form, analytics, Pryon cross-link

What was built in phase 3, how to configure it, and what you still need to decide. Built 2026-12-17, tested locally only.

## 1. The enquiry form

| Piece | File |
|---|---|
| Form UI, client validation, submit | `components/EnquiryForm.tsx` |
| Shared validation rules (zod) | `lib/schema.ts` |
| Endpoint `POST /api/enquiry` | `app/api/enquiry/route.ts` |
| Save to disk (JSON lines) | `lib/server/store.ts` |
| Email notification (SMTP) | `lib/server/mail.ts` |
| Rate limit (in memory) | `lib/server/rateLimit.ts` |
| Config template | `.env.example` |

**Order of work in the endpoint:** same-origin check, size limit, rate limit (5 per 10 minutes per IP), JSON parse, validation, honeypot, **save**, then **email**. It returns success if the lead reached either the file or your inbox, so a mail failure never loses a lead.

**Responses:** `200 {ok:true}`; `400` with per-field messages; `403` wrong or missing `Origin`; `413` too large; `429` with `Retry-After`; `405` for GET; `500` only if both saving and emailing failed.

**What I tested (local dev server):**
- Valid post saves one line and returns 200.
- No Origin and a foreign Origin both return 403.
- Invalid fields return the expected messages; malformed JSON returns 400; an unknown project type returns 400.
- A filled honeypot returns 200 but stores nothing.
- A 25 KB body returns 413; GET returns 405.
- The 6th post from one IP in 10 minutes returns 429 with `Retry-After: 600`.
- Mail against a throwaway local SMTP sink: sends, sets Reply-To to the enquirer, a `Bcc:` injection attempt in the name stays on the subject line and creates no header, and an unreachable server returns `{sent:false}` without throwing.
- In Chrome: empty submit shows four inline errors and focuses the first field; a valid submit shows the success message, resets the form, and the saved record carries `utm.source` and the page path.

**Not tested:** a real SMTP server, a production build, the behaviour behind a real reverse proxy, and screen-reader behaviour.

### Configure (nothing is set yet)

Copy `.env.example` to `.env.local`.

- **No SMTP set:** enquiries are saved to `./.data/enquiries.jsonl` and no email is sent. Fine for testing, but you will not be notified.
- **Email:** set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` and `MAIL_TO`. Do this on the server's environment, never in committed files.
- **Storage location:** `ENQUIRY_STORE_DIR` (default `.data`). It is git-ignored because it holds lead data.

### Things to decide or watch

1. **Persistent disk.** A JSON file only survives if the host keeps the folder between deploys and restarts. Many hosts replace the app folder on each deploy. Point `ENQUIRY_STORE_DIR` at a folder outside the deployed app, or replace `lib/server/store.ts` with a database table. Until then, treat email as the source of truth and set up SMTP.
2. **Client IP.** The limiter uses the first `X-Forwarded-For` value. That is right behind a reverse proxy, but spoofable if the app is exposed directly. Confirm how your host forwards the client IP.
3. **Rate limit is per process.** It resets on restart and is not shared between instances.
4. **Backups and privacy.** The file holds names, emails and project descriptions. Decide how long you keep it and add a privacy page before launch if you advertise to EU or UK visitors. The form says "I only use your details to reply to you."
5. **Spam.** Honeypot plus rate limit only. Add Cloudflare Turnstile or hCaptcha if spam appears.
6. **Success message** contains the `[VERIFY]` reply-time promise; it must be true.

## 2. Analytics

**Superseded 2026-12-18:** the Plausible/Umami option was removed. Tracking is now built in and needs no setup; see [18-tracking.md](18-tracking.md).

**Events** (via `data-track` attributes and `lib/analytics.ts`):

| Event | Props | Fired when |
|---|---|---|
| `cta_click` | `where`: nav, mobile-menu, hero, services, work, footer | A "start a project" or estimate button is clicked |
| `see_work_click` | `where`: hero | Secondary hero button |
| `project_click` | `label`: project name | A project link is clicked |
| `pricing_click` | `label`: package name | "Ask about this" |
| `pryon_click` | `where`: hero, work, about, footer | A link to Pryon |
| `social_click` | `label`: github, linkedin | Social links |
| `email_click` | `where`: about, contact, form-error | A mailto link |
| `booking_click` | none | Booking link (appears once `SITE.bookingUrl` is set) |
| `theme_toggle` | `mode` | Theme button |
| `form_start`, `form_submit`, `form_success`, `form_error` | `kind` on errors: validation, server-validation, rate-limit, server, network | Form lifecycle |

In development the events print to the browser console as `[track]`.

**Attribution:** each enquiry stores `utm_source`, `utm_medium`, `utm_campaign`, the referrer and the page, so you can see which channel produced it even without an analytics tool.

## 3. Cross-link with Pryon

### On this site (done)

Links to Pryon appear in the hero proof line, the work section, About, the FAQ answer about teams (text only) and the footer. They use `SITE.pryon.url` in `lib/site.ts`, currently `https://pryon.in`. Confirm the public URL.

### On the Pryon site (not done; separate repo, your decision)

I did not touch the Pryon repo. Suggested wording and placement:

> **Prefer to work with one developer?** Founder Shubham Dhiman also takes on freelance projects directly at [insanedev.in](https://insanedev.in/?utm_source=pryon&utm_medium=referral).

Places that fit, from least to most prominent: the footer, the team or "Why Pryon" section, the contact section under the form. Keep `rel="noopener"`. Two checks before adding it:

- The Pryon site must describe shared projects (Sessionora, Smart Move) the same way this site does. This site uses Pryon's own project summaries unchanged.
- Decide whether you want Pryon visitors sent to a freelance site, since it can look like a competing offer. The UTM tag lets you measure how many enquiries come from it.

## 4. Still open after phase 3

- Real SMTP details, and where enquiries are stored in production.
- Which analytics provider.
- Pryon public URL and the Pryon-side link.
- Everything in `docs/14-copy-draft.md` section 16 (content), plus phase 4 (SEO, motion, accessibility pass, security headers, production build check).
