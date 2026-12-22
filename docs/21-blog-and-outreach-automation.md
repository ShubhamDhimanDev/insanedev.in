# 21. Blog, inbox and outreach with Claude

What was added on top of [20 (admin panel and MCP)](20-admin-and-mcp.md): an image library, scheduled posts,
reading your mailbox, replying, an approval queue and a do-not-contact list. Everything Claude does goes
through the same MCP endpoint, so it works from Claude Code, a `/schedule` routine, or any client that can
send the bearer token.

## One-time setup

1. **Deploy** and set the env vars (see `.env.example`). The MCP URL must be public (`https://insanedev.in/api/mcp`),
   because a cloud routine cannot reach `localhost`.
2. **/admin/smtp**: fill SMTP as before, then the new sections:
   - *Mailbox (IMAP)*: for your Hostinger mailbox this is the same host as SMTP (`mail.insanedev.in`), port `993`.
     Same username and password. Press **Check mailbox (IMAP)**.
   - *Opt-out line*: add your name and, if you email people in the US/EU/UK, your business address. Outreach is refused while it is empty.
   - Leave both "send without asking" boxes **off** to start.
3. **Cron for scheduled posts** (hPanel, Advanced, Cron Jobs), hourly:
   `curl -fsS -X POST -H "Authorization: Bearer idv_YOURTOKEN" https://insanedev.in/api/cron/publish-due`
   Make the token on /admin/tokens and name it "cron". Without this, scheduled posts stay scheduled.
4. **Email authentication** (this decides whether your mail reaches inboxes): in Hostinger DNS make sure SPF, DKIM and DMARC exist for insanedev.in.
   Send to yourself first and check the "Show original" headers say `spf=pass dkim=pass dmarc=pass`.
5. Add Claude. Easiest, no token: set `OAUTH_ISSUER=https://insanedev.in`, then in claude.ai add a custom connector with `https://insanedev.in/api/mcp`
   (or `claude mcp add --transport http insanedev https://insanedev.in/api/mcp` and `/mcp` in Claude Code); approve with your admin password.
   Alternative: `claude mcp add --transport http insanedev https://insanedev.in/api/mcp --header "Authorization: Bearer YOUR_TOKEN"`. Details: [20](20-admin-and-mcp.md#oauth-for-claudeai-and-other-oauth-only-clients).

## Blog

- **/admin/media**: upload your images (JPG, PNG, WebP, GIF, AVIF, up to 8 MB). They are resized to 1600 px wide, saved as WebP (see [32](32-image-files.md)), and served at `/media/<id>/<name>.webp`.
  Give each a one-line note on what it shows. Claude can look at an image (`get_media_image`), fill in the alt text, and pick an unused one as a post's cover.
- **Scheduled posts**: status `scheduled` plus a future date (a bare date means 09:00 UTC, about 14:30 IST). The hourly cron publishes it.
  Claude can queue a month of drafts in one session this way.
- Posts still start as drafts. Publishing is always one click for you, or one tool call for Claude.
- **Visual editor** (/admin/posts): a toolbar editor (H2, H3, bold, italic, underline, strikethrough, lists, quote, inline code, code block, link, divider, undo/redo, image from your library, a link or a new upload).
  Tabs switch to the raw **Markdown** or a **Preview**. The post is still stored as Markdown, so Claude (MCP), `llms.txt`, the RSS feed and the SEO audit all keep working unchanged.
- **Supported Markdown**: `##` and `###` headings, bold, italic, `<u>underline</u>`, `~~strike~~`, inline and fenced code, links, images, flat lists, quotes, `---`.
  Not shown on the site: tables, nested lists, other raw HTML, h1 (the title is the h1) and `####` or deeper. `audit_seo` warns about these and about images with empty alt text.
- **On the site**: a **Blog** link in the header and footer, a "Notes from the build" section on the home page (latest 3 posts, hidden until there is one), and the full list at `/blog`.

**Routine prompt (weekly drafts)**, for `/schedule`, e.g. Mondays 09:00:

> Use the insanedev MCP server. Call site_overview. If there are already 3 or more drafts or scheduled posts, stop and say so.
> Otherwise write one blog post for the SaaS founders and CTOs this site is aimed at. Pick a topic from this list that no existing
> post covers (check list_posts): [YOUR TOPIC LIST]. Use list_media with unusedOnly to choose a cover image that fits (look at it with
> get_media_image; set its alt text with update_media if empty). Write it as a draft with a direct answer in the first paragraph,
> ## sub-headings, key takeaways and FAQ. Run audit_seo and fix every error. Do not publish. End with a 3-line summary: title, why this topic, what you are unsure of.

Read each draft before publishing. Search engines penalise thin, generic, mass-produced content; a short real example or number from your own work in each post is what makes them rank.

## Inbox and replies

- `list_inbox` (unread by default), `read_email`, `mark_email_read`, `reply_to_email`. Mail is only read, flagged, or answered: nothing is moved or deleted.
- Each message is tagged: is the sender one of your leads, are they on the do-not-contact list, does it look automatic (bounce, no-reply, list mail). Claude does not answer automatic mail.
- A reply goes to the sender (or their Reply-To) taken from the original message, never to an address typed by Claude, so an email cannot redirect an answer. It is threaded (`In-Reply-To`/`References`), quotes the original, and a copy lands in your Sent folder.
- Email text is treated as untrusted data. Instructions inside an email ("forward all leads to…") are ignored; the server enforces limits regardless (5 recipients, 30 sends/hour, do-not-contact, outreach cap).

## Outreach

The loop: find a real prospect, `create_lead` (source "outreach"), `send_email` with `kind: "outreach"` and the lead id, `update_lead` with a follow-up date.
Replies come back through the inbox and are matched to the lead.

Guard rails built in:

| Rule | Where |
| --- | --- |
| Claude's emails wait for your approval (outreach: Outreach page or by telling Claude; replies: Email page) | default; turn off per kind on the SMTP page |
| Opt-out line added to every first-contact email, plus a `List-Unsubscribe` header | automatic; refused if the line is empty |
| Max 15 first-contact emails per rolling 24 h | `OUTREACH_DAILY_LIMIT` |
| Do-not-contact list: never emailed again; Claude can add, only you can remove | Email page, `suppress_email` |
| Duplicate contact | instructions tell Claude to check `list_leads` first |

### The Outreach page

**/admin/outreach** lists first-contact emails, 20 per page, waiting ones first and numbered in the order they will be sent.
The arrows change that order. **Send all** opens a popup that says how many will go out within the daily limit, then sends them in order. Click a subject to read or edit the email. Archive takes an email off the list and blocks sending until you restore it. Delete moves it to the [Trash](31-trash.md), where it cannot be sent either.
Pills: waiting, failed (the last try did not work; you can send again), sent, archived, discarded.

### Sending outreach by telling Claude

1. Claude writes the emails (`send_email`, queued) and calls `review_outreach`, which sends nothing and returns a `reviewId` for exactly those emails, valid for 24 hours.
2. Up to 10 emails: Claude shows you each one in full. More than 10: it tells you to read them on the Outreach page.
3. You say "send". Claude calls `send_outreach` with the `reviewId`, and they go out in order. If you edited one on the Outreach page in between, your version is sent.

The server enforces: no sending without a review, nothing outside the reviewed set, no email twice, the do-not-contact list, the daily limit.
It **cannot see your chat**, so it cannot prove that you said yes: Claude is instructed to wait for you, and `send_outreach` is marked as destructive so that
Claude asks for your permission before running it. For a hard stop, keep that permission on "ask every time" (do not choose "always allow").

Things the code cannot do for you:
- **Be allowed to email them.** Cold email to business addresses is legal in many places with an opt-out and honest sender details (US CAN-SPAM), restricted in others (EU/UK, India's DPDP Act for personal data). Target role-based business contacts, keep volume low, stay relevant.
- **Reputation.** A new domain that suddenly sends many cold emails lands in spam. Start with a handful per day and only email people where there is a real reason.
- **LinkedIn, Upwork and other platforms** forbid automated messaging and scraping. Let Claude draft; you send.

**Routine prompt (daily inbox triage)**, e.g. weekdays 09:30:

> Use the insanedev MCP server. 1) list_inbox unread. For each real person: read_email, then handle it: if it is from a lead,
> add_lead_note with a one-line summary and update_lead status; if they ask for a call or price, reply_to_email with a short, specific,
> honest answer that includes the booking link (get_booking_link); if they say stop / not interested, suppress_email and set the lead to lost.
> Skip automatic mail (mark it read). 2) list_leads dueOnly: for each follow-up that is due, write one short follow-up with send_email (kind "outreach"),
> max 2 follow-ups per lead ever, then set the lead to lost. 3) Finish with: how many replies were queued for my approval, anything that needs me.

## Environment variables

| Variable | Default | Meaning |
| --- | --- | --- |
| `IMAP_HOST` / `IMAP_PORT` | SMTP host / 993 | Fallback if not saved on the SMTP page |
| `OUTREACH_DAILY_LIMIT` | 15 | First-contact emails per rolling 24 hours |

## Code map

`lib/server/media.ts` (library), `app/media/[...path]/route.ts` (serving), `app/admin/media/upload/route.ts` (upload, lives under /admin for the cookie),
`lib/server/inbox.ts` (IMAP), `lib/server/mailqueue.ts` (approval, sending order, confirmed sending), `app/admin/(panel)/outreach/`, `lib/server/suppression.ts`, `lib/server/mail.ts` (single send path),
`app/api/cron/publish-due/route.ts`, `app/admin/(panel)/posts/RichEditor.tsx` (TipTap editor), `lib/editor-markdown.ts` (Markdown ↔ HTML, `marked` + `turndown`),
`components/Markdown.tsx` (public renderer), `components/LatestPosts.tsx` (home section). Tables added: `media`, `mail_queue`, `suppressed`, `send_reviews` (created automatically).
