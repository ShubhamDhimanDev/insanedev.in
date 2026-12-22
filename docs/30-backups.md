# 30. Backups

The site backs up its database and the uploaded images every night at 02:00 India time (20:30 UTC), and again before each deploy. On the server the files are in `~/web/insanedev.in/backups/`, next to `public_html`, so they cannot be opened from the web. Files older than 7 days are deleted, but only after a new backup has worked.

| File | Made |
| --- | --- |
| `insanedev-daily-<date>T<time>Z.sql.gz` | Every night |
| `insanedev-deploy-<date>T<time>Z.sql.gz` | Before a deploy |
| `insanedev-manual-<date>T<time>Z.sql.gz` | When you ask Claude, or by hand: `node scripts/backup.mjs` in `public_html` |

Next to each one, with the same date, is `….images.tar`: the uploaded images at that moment ([32](32-image-files.md)).

`/admin/setup` lists them, and shows the error if the last nightly backup failed. If the site was down at 02:00, the backup is made about a minute after it starts again.

These files are on the same server as the site. They help after a wrong change or a bad deploy, but not if the server itself is lost. For that, download one now and then, or rely on Hostinger's weekly server backup.

## Ask Claude for one

Say "make a backup" in a chat that has the insanedev.in connector. Claude calls `create_backup` and tells you the file names and sizes; `list_backups` shows what is there. At most 10 a day this way, because each is a full copy. Claude cannot restore, download or delete backups.

After the deploy that adds these tools, refresh the connector in claude.ai so Claude sees them.

## Restore one

Restoring replaces every table with the copy, so anything added since then is lost. Make a backup of the current state first.

```bash
cd ~/web/insanedev.in/public_html
node scripts/backup.mjs
gunzip -c ../backups/insanedev-daily-20261222T203000Z.sql.gz | mysql -h 127.0.0.1 -u DB_USER -p DB_NAME
pm2 restart insanedev-next
```

Images that were deleted forever since then, or lost, come back from the file of the same date. It only adds and replaces files:

```bash
tar -xf ../backups/insanedev-daily-20261222T203000Z.images.tar -C ../images
```

`DB_USER` and `DB_NAME` are in `DATABASE_URL` in the `.env` file.

## Code map

`scripts/backup.mjs` makes one backup and deletes old ones. `lib/server/backups.ts` decides when, started by `instrumentation.ts`. `scripts/deploy.sh` runs it before the build. `BACKUP_DIR` changes the folder (a full path).
