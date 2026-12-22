# 31. Trash and soft delete

Deleting something in the admin panel, or through Claude, moves it to **Trash** (`/admin/trash`, under Settings). It disappears from the site, the lists, the counts and Claude's tools at once, but it stays in the database until you press **Delete forever**. Nothing leaves the Trash by itself.

What goes there: blog posts, comments, leads, images, image prompts, reference pictures, social posts, tasks, queued emails, sent mail records and do-not-contact addresses.

## Restoring

- A post comes back with its comments, a comment with its replies, and an image prompt with its reference pictures. Something you had deleted earlier on its own stays in the Trash.
- A comment, reply or reference picture cannot come back while the thing it belongs to is still in the Trash. The page tells you what to restore first.
- A post in the Trash gives its address free. If another post took it, the restored one gets a new address (`my-post-2`), and the message says so.
- A scheduled post whose time has passed comes back as a draft, so it does not go live by surprise.
- An image that came from an image prompt comes back to the library, but is not tied to that prompt again.

## When someone asks you to delete their data

1. Delete the lead, then open Trash and press **Delete forever** on it. That also removes its notes and the queued and sent emails that went to that person. The do-not-contact list is left alone, so you cannot email them again by accident.
2. Delete their comments the same way.
3. Deleting an image forever also deletes its files. The nightly backups still hold the data until they are 7 days old. See [30](30-backups.md).

Outreach sent in the last 24 hours counts towards the daily limit, also from the Trash. Deleting it forever is refused until the day has passed. When a lead is deleted forever sooner than that, the email is emptied (no address, subject or text) and only its time stays until the limit no longer needs it.

## Claude (MCP)

The `delete_*` tools move things to the Trash. Claude has no tool to restore from it or to delete forever.

## What is still deleted at once

Claude access tokens, expired sign-in codes, outreach review records, and the daily secret for visitor ids (`event_salts`), which has to go so that visitors stay anonymous. None of these are useful after they are deleted.

## Code map

- `deleted_at` is empty while a row is in use, as in Laravel. The tables are listed in `SOFT_DELETE_TABLES` (`lib/server/schema.ts`). **Every query for normal use must say `deleted_at IS NULL`.**
- `lib/server/soft-delete.ts`: `moveToTrash`, and `CHILDREN` for what goes along with a parent (same `deleted_at` as the parent).
- `lib/server/trash.ts`: list, restore, delete forever. A new type needs an entry in `lib/trash-types.ts` and in `LIST`.
- Posts are unique on `live_slug`, a column the database works out itself: the slug, or empty for a post in the Trash.

## Changing tables

New tables go in `SCHEMA`. Changes to existing tables go at the end of `MIGRATIONS`, both in `lib/server/schema.ts`. Each one runs once, the first time the new version uses the database, and is noted in the table `schema_migrations`. A deploy runs them during the build, while the old version is still answering visitors, so only add things; never remove or rename a column the old version uses.
