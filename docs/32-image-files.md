# 32. Image files on disk

Uploaded images and reference pictures are files in `~/web/insanedev.in/images/`, next to `public_html`, so a deploy never touches them and the web server does not show the folder. The site serves library images at the same `/media/<id>/<name>.webp` addresses as before. The database keeps the details (name, alt text, size), which makes it and its backups small.

| File | What |
| --- | --- |
| `<id>.webp` | Library image |
| `<id>.thumb.webp` | Its small copy |
| `refs/<id>.png` | Reference picture of an image prompt, only for the signed-in owner |

## How a picture gets there

1. An upload is saved in the database and in the folder.
2. Every hour the site checks the pictures that are still in the database. It writes files that are missing, and once a file is a day old and exactly the same, it empties the database copy.

So images from before this change move by themselves: the files appear within a minute after the deploy, and the database copies go a day later. Until then you can still go back to the older version of the site. After that, an older version would not find the images.

If the folder cannot be written, everything keeps working from the database, and `/admin/setup` shows the error.

The nightly backup includes the folder ([30](30-backups.md)).

## Code map

`lib/server/image-files.ts` (folder, read, write, the hourly job, started by `instrumentation.ts`). `MEDIA_DIR` changes the folder (a full path); in development it is `.data/images`. The database changes are in `MIGRATIONS` in `lib/server/schema.ts`.
