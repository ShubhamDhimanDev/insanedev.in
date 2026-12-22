# 22. Blog comments and replies (2026-12-20)

Readers can comment on published posts and reply to each other. No accounts, no third-party service.

## For readers
- Under each post: comments (oldest first), a **Reply** link on every comment, and a "Leave a comment" form (name, optional email that is never shown, text up to 2,000 characters).
- Replies go one level deep. Answering a reply joins the same thread. Your own replies show an **Author** tag.
- Plain text only: nothing a visitor writes is run as HTML. Comments with more than 2 links are refused.

## For you (admin)
- **Comments** in the sidebar: Waiting / Published / Spam / All, with Approve, Unpublish, Spam, Reply (published at once) and Delete (moves the comment and its replies to the [Trash](31-trash.md)). Filter by post with the "Comments (n)" button in a post's editor. The Dashboard shows how many are waiting.
- **Moderation** setting on that page: *Wait for my approval* (default) or *Publish at once* (a comment with a link still waits). You get an email for each new comment when SMTP is set up.
- **Per post:** the post editor has "Allow comments on this post". Off = no form and "Comments are closed"; comments already approved stay visible. Claude can set `commentsEnabled` through `update_post`.

## Spam protection
Same-origin only, 5 comments per 10 minutes per IP (the address is not stored), a hidden honeypot field, forms submitted in under 2.5 s are dropped silently, exact repeats are refused, the owner's name cannot be used, and submissions stop while 300 comments are waiting.

## Technical
- Table `comments` (`post_id` and `parent_id` cascade on delete). Public list is cached under the `comments` tag and refreshed whenever a comment is approved, replied to, deleted or restored.
- API: `POST /api/comments`. Code: `lib/server/comments.ts`, `components/CommentsSection.tsx`, `app/admin/(panel)/comments/`.
- Claude: read-only `list_comments` (visitor text, treated as data) and a pending count in `site_overview`. Moderating and replying are admin-panel only.
