import "server-only";
import { execFile } from "node:child_process";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { dbConfigured } from "./db";

/**
 * Daily backups of the database and the uploaded images. scripts/backup.mjs makes and prunes the files; this decides when, and lists them
 * for the admin Database page. The check runs inside the site (instrumentation.ts), so no cron job is needed.
 */

const DAY_MS = 86_400_000;
const CHECK_EVERY_MS = 10 * 60_000;
/** The daily backup is due at 20:30 UTC, which is 02:00 in India. */
const DUE_AT_MS = (20 * 60 + 30) * 60_000;
const FILE_RE = /^insanedev-(daily|deploy|manual)-(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z\.(sql\.gz|images\.tar)$/;

export const backupDir = () => path.resolve(/*turbopackIgnore: true*/ process.env.BACKUP_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), "..", "backups"));

export type Backup = { name: string; kind: "daily" | "deploy" | "manual"; at: string; bytes: number; images: boolean };

/** Newest first. Empty when there is no folder yet. */
export async function listBackups(): Promise<Backup[]> {
  const names = await readdir(/*turbopackIgnore: true*/ backupDir()).catch(() => [] as string[]);
  const found = names.flatMap((name) => {
    const m = FILE_RE.exec(name);
    return m ? [{ name, kind: m[1] as Backup["kind"], at: `${m[2]}-${m[3]}-${m[4]}T${m[5]}:${m[6]}:${m[7]}Z`, images: m[8] === "images.tar" }] : [];
  });
  const rows = await Promise.all(found.map(async (b) => ({ ...b, bytes: (await stat(/*turbopackIgnore: true*/ path.join(backupDir(), b.name))).size })));
  return rows.sort((a, b) => b.at.localeCompare(a.at) || Number(a.images) - Number(b.images));
}

// On globalThis because Next.js can load this module more than once in one process.
const g = globalThis as unknown as { __idBackups?: { timer: NodeJS.Timeout; error?: string } };

/** Why the last daily backup failed, if it did. */
export const lastBackupError = () => g.__idBackups?.error;

/** When the newest daily backup should have been made. */
const lastDue = (now: number) => Math.floor((now - DUE_AT_MS) / DAY_MS) * DAY_MS + DUE_AT_MS;

async function backupIfDue() {
  const due = lastDue(Date.now());
  if ((await listBackups()).some((b) => b.kind === "daily" && !b.images && Date.parse(b.at) >= due)) return;
  await new Promise<void>((resolve, reject) => {
    execFile(process.execPath, [/*turbopackIgnore: true*/ path.join(process.cwd(), "scripts", "backup.mjs"), "daily"], { timeout: 30 * 60_000 }, (err, _out, stderr) => (err ? reject(new Error(stderr.trim() || err.message)) : resolve()));
  });
}

/** Starts the check. If the site was down when a backup was due, it is made soon after the next start. */
export function startDailyBackups() {
  if (g.__idBackups || !dbConfigured()) return;
  let running = false;
  const check = async () => {
    if (running) return;
    running = true;
    try {
      await backupIfDue();
      state.error = undefined;
    } catch (err) {
      state.error = err instanceof Error ? err.message : "unknown error";
      console.error("[backup]", state.error);
    } finally {
      running = false;
    }
  };
  const state: { timer: NodeJS.Timeout; error?: string } = { timer: setInterval(check, CHECK_EVERY_MS) };
  g.__idBackups = state;
  setTimeout(check, 60_000);
}
