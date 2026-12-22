import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, open, readFile, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { dbConfigured, exec, query } from "./db";

/**
 * Image files on disk: library images (table media) and reference pictures (table image_prompt_refs).
 *
 * An upload is saved in the database and on disk. moveImagesToDisk() empties the database copy once the file
 * is a day old and identical, so by then it is in a backup and the deploy that made it has proven itself.
 * Reading takes the file, or else the database copy, so a disk problem never loses a picture.
 */

export const imagesDir = () =>
  path.resolve(
    /*turbopackIgnore: true*/ process.env.MEDIA_DIR || (process.env.NODE_ENV === "production" ? path.join(/*turbopackIgnore: true*/ process.cwd(), "..", "images") : ".data/images"),
  );

export const mediaFile = (id: string, size: "full" | "thumb") => `${id}${size === "thumb" ? ".thumb" : ""}.webp`;
export const referenceFile = (id: string) => path.join("refs", `${id}.png`);
const at = (name: string) => path.join(/*turbopackIgnore: true*/ imagesDir(), name);

/** Written under another name first, so a half-written file is never served. */
async function write(name: string, data: Buffer): Promise<void> {
  const target = at(name);
  await mkdir(/*turbopackIgnore: true*/ path.dirname(target), { recursive: true });
  const partial = `${target}.${randomUUID()}.tmp`;
  try {
    const handle = await open(/*turbopackIgnore: true*/ partial, "wx", 0o644);
    try {
      await handle.writeFile(data);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await rename(/*turbopackIgnore: true*/ partial, target);
  } catch (err) {
    await rm(/*turbopackIgnore: true*/ partial, { force: true });
    throw err;
  }
}

/** Saves the files of a new picture. A failure is only logged: the database has the picture, and the hourly job tries again. */
export async function saveImageFiles(files: [name: string, data: Buffer][]): Promise<void> {
  try {
    for (const [name, data] of files) await write(name, data);
  } catch (err) {
    console.error("[images] could not write to", imagesDir(), (err as Error).message);
  }
}

/** The first of these files that exists. */
export async function readImageFile(...names: string[]): Promise<Buffer | null> {
  for (const name of names) {
    const data = await readFile(/*turbopackIgnore: true*/ at(name)).catch(() => null);
    if (data?.length) return data;
  }
  return null;
}

export async function removeImageFiles(names: string[]): Promise<void> {
  for (const name of names) await rm(/*turbopackIgnore: true*/ at(name), { force: true });
}

const DAY_MS = 86_400_000;

/** True when the file is there, has exactly these bytes and is at least a day old. Writes it when it is missing or different. */
async function settled(name: string, data: Buffer): Promise<boolean> {
  const onDisk = await readImageFile(name);
  if (onDisk?.equals(data)) return Date.now() - (await stat(/*turbopackIgnore: true*/ at(name))).mtimeMs > DAY_MS;
  await write(name, data);
  return false;
}

/** Copies every picture that is still in the database to disk, and empties the database copies that are no longer needed. */
export async function moveImagesToDisk(): Promise<void> {
  // One at a time, so memory use stays small.
  for (const { id } of await query("SELECT id FROM media WHERE data IS NOT NULL")) {
    const row = (await query("SELECT data, thumb FROM media WHERE id = ? AND data IS NOT NULL", [id]))[0];
    if (!row) continue;
    const full = await settled(mediaFile(id, "full"), row.data);
    const thumb = row.thumb ? await settled(mediaFile(id, "thumb"), row.thumb) : true;
    if (full && thumb) await exec("UPDATE media SET data = NULL, thumb = NULL WHERE id = ?", [id]);
  }
  for (const { id } of await query("SELECT id FROM image_prompt_refs WHERE data IS NOT NULL")) {
    const row = (await query("SELECT data FROM image_prompt_refs WHERE id = ? AND data IS NOT NULL", [id]))[0];
    if (row && (await settled(referenceFile(id), row.data))) await exec("UPDATE image_prompt_refs SET data = NULL WHERE id = ?", [id]);
  }
}

// On globalThis because Next.js can load this module more than once in one process.
const g = globalThis as unknown as { __idImages?: { timer: NodeJS.Timeout; error?: string } };

/** Why the last hourly run failed, if it did. */
export const lastImagesError = () => g.__idImages?.error;

/** Starts the hourly job. Never during a build: the build folder is not where the site runs. */
export function startImageMover() {
  if (g.__idImages || !dbConfigured()) return;
  const run = () =>
    moveImagesToDisk().then(
      () => void (state.error = undefined),
      (err) => {
        state.error = err instanceof Error ? err.message : "unknown error";
        console.error("[images]", state.error);
      },
    );
  const state: { timer: NodeJS.Timeout; error?: string } = { timer: setInterval(run, 60 * 60_000) };
  g.__idImages = state;
  setTimeout(run, 30_000);
}
