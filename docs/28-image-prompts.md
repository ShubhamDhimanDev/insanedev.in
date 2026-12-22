# 28. Image prompts

`/admin/image-prompts` (Content, Image prompts) lists the images the site needs. Claude, or you, writes a prompt; you make the image in any image tool and upload it.

## The page

It opens on the queue, so you see only the images that are waiting to be made. The other tabs are Draft, Uploaded and All (`?status=draft`, `uploaded` or `all`); a second row filters by use. Each prompt is one row with its buttons: View (the full prompt and details in a popup), Copy, Upload, move between draft and queue, Edit and Delete. "New prompt" and "Ask Claude" are at the top.

## Statuses

| Status | Meaning |
| --- | --- |
| draft | The prompt still needs work |
| queue | Ready for you to make the image |
| uploaded | The image is in the library (`/admin/media`) |

"Uploaded" is set by adding an image, never by hand. "Back to queue" unties the image, which stays in the library. Deleting the image from the library also puts its prompt back in the queue.

## References (optional)

A prompt can carry what the image generator should follow, such as a product's logo:

- **Files:** up to 6 pictures, added by Claude or with "Add reference image" in the View popup. Download them there and give them to the image generator with the prompt.
- **Text:** "References to find" says what to search for, or links to it.

Reference files are kept as PNG files ([32](32-image-files.md)) with the prompt and go to the [Trash](31-trash.md) with it. Only the signed-in owner can open them: they never go into the image library or on the site, because they usually belong to someone else. Check the logo owner's rules before publishing a picture that shows it. SVG files are not accepted.

## Adding the image

- **In the admin:** press "Upload" on the prompt. The prompt's alt text and its "What it shows (for Claude)" note are saved on the image.
- **In a chat with Claude:** attach the file. Claude calls `create_image_upload_link`, which returns an address that takes one file (up to 8 MB) for 15 minutes, and sends the file there with `PUT /api/image-upload`. This needs a Claude session that can run commands and reach insanedev.in, such as Claude Code or a project; elsewhere, upload in the admin.

An uploaded image is not shown anywhere until it is set as a post's cover, a post's share image or the site share image (SEO page). An image in use as the site share image now counts as used, so it cannot be deleted by accident.

## Claude tools (MCP)

`list_image_prompts`, `create_image_prompt`, `update_image_prompt` (also ties an existing library image to a prompt with `mediaId`), `delete_image_prompt`, `create_image_upload_link` (with `reference: true` it adds a reference file), `delete_image_reference`.

## Code map

Tables `image_prompts` and `image_prompt_refs` in `lib/server/schema.ts` (created automatically). Shared rules: `lib/image-prompt-types.ts`. Logic: `lib/server/image-prompts.ts`. Upload links: `lib/server/upload-link.ts` (signed with the admin secret, single use) and `app/api/image-upload/route.ts`. Reference files are served by `app/admin/image-prompts/reference/[id]/route.ts`.
