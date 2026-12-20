# Social media posts and code copy

## Copy button on code blocks
Every fenced code block in a blog post gets a copy icon in its top-right corner (`components/CodeBlock.tsx`, drawn by `components/Markdown.tsx`). It copies the code only (not the language label), shows a check for about two seconds, and falls back to a hidden textarea where the browser blocks the Clipboard API. Inline `code` is not given a button.

`components/CopyButton.tsx` is the one copy button used here and in the admin panel.

## Social media (admin: Social media, `/admin/social`)
Ready-to-paste text for X, LinkedIn, Threads, Facebook, Instagram and "message / email". **Nothing is posted for you**: Claude (or you) saves the text, and you copy it and post it yourself.

- Table `social_posts` (see `lib/server/schema.ts`), logic in `lib/server/social.ts`, shared rules in `lib/social-types.ts`.
- Each saved post has a platform, a kind (blog post, about me, booking link, other), a label only you see, the text, an optional link and a status (ready or posted).
- Length limits are enforced: X 280 (a link counts as 23), Threads 500, Instagram 2200, LinkedIn and Facebook 3000, messages 4000. Over the limit is refused, so Claude has to shorten it.
- `{link}` in the text is replaced by the link; without it the link goes on a new line at the end.
- Links to insanedev.in get `utm_source` (the platform), `utm_medium` and `utm_campaign` (the post slug) added, so Analytics shows which platform brought visitors. Other links (such as your booking page) are left alone.
- The page has a Copy text button for each post, "Open in X / LinkedIn / Threads" (opens the site's compose box with the text filled in; you press Post), Mark as posted, Edit and Delete, plus a Quick copy panel (website, booking link, email, profiles, newest blog post links with and without tracking), a form to write your own, and example requests to give Claude.

### Claude tools (MCP)
- `get_share_links`: site, email, profiles, booking link and the newest published posts. Claude starts here.
- `create_social_post`: platform, kind, label, text, optional link or `postId` of a published blog post.
- `list_social_posts`, `update_social_post` (including status posted/draft), `delete_social_post`.
- Claude cannot post anywhere; the server instructions tell it never to invent clients, results or numbers.
