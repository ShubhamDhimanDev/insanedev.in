# 20. Admin panel and Claude (MCP)

## Turn it on

1. In `.env.local` (and in your host's environment variables): `ADMIN_PASSWORD=<long passphrase>`.
   Also add the database (see Data below). Optional: `ADMIN_SESSION_SECRET=<random string>` (signs the login cookie and encrypts the SMTP password).
2. `npm run dev`, open `/admin`, log in.
3. `/admin/smtp`: add your SMTP details, then "Check connection" and "Send test".

## What is where

| Page | What it does |
| --- | --- |
| `/admin` | What waits for you (tasks, leads, outreach, replies, comments, images, social posts), recent activity, setup checklist |
| `/admin/analytics` | Visits, with filters (see [18](18-tracking.md)) |
| `/admin/tasks` | Your private to-do list (see [29](29-tasks.md)) |
| `/admin/posts` | Blog posts in Markdown: drafts, publish, SEO fields, takeaways and FAQ per post |
| `/admin/image-prompts` | Prompts for images the site needs, with a status and an upload button (see [28](28-image-prompts.md)) |
| `/admin/seo` | Home title/description, title template, share image, verification codes, indexing on/off, extra robots rules, SEO check |
| `/admin/aeo` | llms.txt summary, key facts, extra FAQ, per-crawler allow/block, llms.txt preview |
| `/admin/leads` | Every enquiry: status, follow-up date, notes, reply by email, add by hand, export CSV, delete |
| `/admin/outreach` | First-contact emails written by Claude, in sending order: send, archive, delete, edit |
| `/admin/email` | Compose and send; replies waiting for approval; log of everything sent |
| `/admin/booking` | Booking link + button text (shown in Contact, under every post, in llms.txt) |
| `/admin/smtp` | Outgoing mail settings (password stored encrypted) |
| `/admin/setup` | Database connection, row counts, list of backups |
| `/admin/tokens` | Tokens for Claude |
| `/admin/trash` | Everything deleted, by you or Claude: restore it, or delete it forever. See [31](31-trash.md) |

Public side: `/blog`, `/blog/<slug>`, `/blog/rss.xml`, `/llms.txt`, `/llms-full.txt`, plus posts in `/sitemap.xml`.
Saving in the panel (or through Claude) updates the live site straight away; no rebuild.

## Data (MySQL / MariaDB)

1. Create an empty database and a user for it (on Hostinger: hPanel, Databases).
2. Set `DATABASE_URL=mysql://USER:PASSWORD@127.0.0.1:3306/DATABASE` (or the `MYSQL_*` variables, see `.env.example`).
   Use `127.0.0.1`, not `localhost`. On Hostinger set it as a Node.js environment variable and redeploy.
3. Open `/admin/setup`: it shows the connection, server version and row counts. Tables are created automatically.
4. If you have data from the file-based version (`.data/`), `/admin/setup` offers "Import into MySQL" (safe to run twice; the files stay).

Tables: `leads`, `lead_notes`, `posts` (extra fields in a JSON column), `settings` (rows `seo`, `aeo`, `booking`, `smtp`),
`sent_mail`, `mcp_tokens` (SHA-256 only). Schema: `lib/server/schema.ts`. Uploaded images are files in `~/web/insanedev.in/images` (see [32](32-image-files.md)). Both are backed up every day (see [30](30-backups.md)).
Without a database the public site and a first build still work (empty blog, default settings); the admin sends you to `/admin/setup`
and enquiries from the form cannot be saved until it is connected.
Tracking events (page views and clicks) still go to `${ENQUIRY_STORE_DIR:-.data}/events.jsonl`.

## Claude (MCP)

Endpoint: `POST /api/mcp` (Streamable HTTP, stateless, JSON responses). Two ways to authenticate:

1. **OAuth** (claude.ai custom connector, or Claude Code with `/mcp`): no token to paste. The client discovers the login page by itself, you enter your admin password once to approve, and it gets a 1-hour access token plus a rotating 30-day refresh token. See "OAuth" below.
2. **Static token**: `Authorization: Bearer idv_…` (create it in `/admin/tokens`; only its hash is stored; revoke any time). Needed for scripts such as the cron job.

```
claude mcp add --transport http insanedev https://insanedev.in/api/mcp --header "Authorization: Bearer YOUR_TOKEN"
```

The committed `.mcp.json` also defines it, reading `INSANEDEV_MCP_URL` (default `http://localhost:3000/api/mcp`)
and `INSANEDEV_MCP_TOKEN` from your environment.

Tools: `site_overview`; `list_posts` `get_post` `create_post` `update_post` `publish_post` `unpublish_post` `delete_post`;
`get_seo_settings` `update_seo_settings` `audit_seo`; `get_aeo_settings` `update_aeo_settings` `preview_llms_txt`;
`get_booking_link` `set_booking_link`; `list_leads` `get_lead` `update_lead` `add_lead_note` `create_lead` `delete_lead`;
`send_email` `list_sent_emails`.
Added in [21](21-blog-and-outreach-automation.md): `list_media` `get_media_image` `update_media` `delete_media`;
`list_inbox` `read_email` `mark_email_read` `reply_to_email` `list_email_queue` `review_outreach` `send_outreach`; `suppress_email` `list_suppressed`.
Added in [29](29-tasks.md): `list_tasks` `create_task` `update_task` `delete_task`.
Added in [30](30-backups.md): `create_backup` `list_backups`.

Deliberately not available to Claude: SMTP settings and tokens. It only learns whether email is configured.

Safety notes
- Lead text comes from strangers. The server instructions and tool output tell Claude to treat it as data.
- `send_email`: max 5 recipients, 30 per hour, header injection stripped, everything logged in `/admin/email`. Since doc 21, Claude's emails wait for your approval unless you turn that off on the SMTP page. Claude can send queued outreach after you confirm (`review_outreach`, then `send_outreach`): see [21](21-blog-and-outreach-automation.md#sending-outreach-by-telling-claude).
- Claude can publish posts and turn indexing on; the instructions say to confirm launch-type changes first.
- OAuth grants are listed under "Connected apps" on `/admin/tokens`, where each can be revoked.

## OAuth (for claude.ai and other OAuth-only clients)

Set `OAUTH_ISSUER=https://insanedev.in` in production (without it the address is taken from the request, which is fine locally).
Connect: in claude.ai add a custom connector with `https://insanedev.in/api/mcp`; in Claude Code run `claude mcp add --transport http insanedev https://insanedev.in/api/mcp`, then `/mcp` to sign in. A page on insanedev.in asks for your admin password and shows who is asking.

What is implemented (OAuth 2.1 profile for MCP):

| Piece | Where |
| --- | --- |
| Discovery: RFC 9728 and RFC 8414 | `/.well-known/oauth-protected-resource[/api/mcp]`, `/.well-known/oauth-authorization-server`; a 401 from `/api/mcp` carries `resource_metadata` |
| Dynamic client registration (RFC 7591), public clients only | `POST /oauth/register` (20 per hour per address) |
| Authorization code + PKCE (S256 only, no `plain`) | `/oauth/authorize` |
| Tokens, refresh rotation | `POST /oauth/token` |

Safety properties (all covered by tests): a redirect URI must match one registered exactly, and an unregistered one gets an error page, never a redirect; redirect URIs must be https, `http://localhost`, or an app scheme; the client name is HTML-escaped; wrong passwords are rate limited (8 per 15 min); codes live 5 minutes and work once, and reusing a code revokes the tokens it made; refresh tokens rotate, and reusing an old one closes the whole connection; tokens are stored as SHA-256 only; unknown redirect hosts get a warning on the approval page.
Tables: `oauth_clients`, `oauth_codes`, `oauth_tokens`. Code: `lib/server/oauth.ts`, `app/oauth/*`, `app/.well-known/*`.
Static tokens keep working next to OAuth, and the cron endpoint accepts static tokens only.

## Page layout

List pages share one layout: filters on top, one row per item, and small buttons at the end of the row. Details and forms open in a popup (`app/admin/_components/Popup.tsx`, which also has `ActionButton` for one-click actions). Styles: `.adm-filters`, `.adm-list`, `.adm-row-*` and `.adm-popup` in `app/admin/admin.css`.

## Recent activity

The list on the Dashboard comes from `lib/server/activity.ts`. It has no table of its own: it reads the dates each section already keeps and joins the same kind of thing on the same day (India time) into one line. Edits and deletions leave no date, so they are not listed. A new section needs one entry in `KINDS`.

## Code map

`lib/server/*` services (used by both the panel and MCP): `db` (pool + schema), `posts`, `leads`, `settings`, `smtp`, `mail`, `seo`, `tokens`, `auth`, `legacy-import`.
`lib/content.ts` cached readers the public pages use (tags `settings`, `posts`, busted on every save).
`lib/server/mcp.ts` tool definitions. `app/api/mcp/route.ts` transport. `app/admin/**` UI and `actions.ts`.
