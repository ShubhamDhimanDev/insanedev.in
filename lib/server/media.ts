import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { RowDataPacket } from "mysql2/promise";
import { exec, iso, query, sqlTime } from "./db";
import { mediaFile, readImageFile, saveImageFiles } from "./image-files";
import { moveToTrash } from "./soft-delete";
import { readSettings } from "./settings";
import { slugify } from "@/lib/posts-types";

/**
 * Blog image library. The details are in the database and the files in a folder outside the
 * project (image-files.ts), so both survive a redeploy. They are served by
 * app/media/[...path]/route.ts. SVG is not accepted
 * (it can carry scripts). Every upload is re-encoded by sharp, so what is stored
 * is always a clean WebP, whatever the uploaded file claimed to be.
 */

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const MAX_LIBRARY = 500;
const MAX_WIDTH = 1600;
const THUMB_WIDTH = 480;
export const IMAGE_FORMATS = new Set(["jpeg", "png", "webp", "gif", "avif", "heif"]);

export type Media = {
  id: string;
  filename: string;
  /** Path to use in a post: cover image, share image or ![alt](url) in the body. */
  url: string;
  bytes: number;
  width: number;
  height: number;
  alt: string;
  /** What the picture shows. Helps Claude choose the right image for a post. */
  note: string;
  createdAt: string;
};

export type MediaWithUse = Media & { usedIn: { id: string; title: string; href: string }[] };

const fileBase = (name: string) => slugify(name.replace(/\.[^.]+$/, "")) || "image";
export const mediaUrl = (id: string, filename: string) => `/media/${id}/${fileBase(filename)}.webp`;

function toMedia(r: RowDataPacket): Media {
  return {
    id: r.id,
    filename: r.filename,
    url: mediaUrl(r.id, r.filename),
    bytes: Number(r.bytes),
    width: Number(r.width),
    height: Number(r.height),
    alt: r.alt,
    note: r.note,
    createdAt: iso(r.created_at)!,
  };
}

const COLS = "id, filename, bytes, width, height, alt, note, created_at";

export type MediaResult = { ok: true; media: Media } | { ok: false; error: string };

export async function addMedia(input: { buffer: Buffer; filename: string; alt?: string; note?: string }): Promise<MediaResult> {
  if (input.buffer.length === 0) return { ok: false, error: "The file is empty." };
  if (input.buffer.length > MAX_UPLOAD_BYTES) return { ok: false, error: `${input.filename}: larger than ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.` };
  const count = Number((await query<RowDataPacket>("SELECT COUNT(*) AS n FROM media WHERE deleted_at IS NULL"))[0]?.n ?? 0);
  if (count >= MAX_LIBRARY) return { ok: false, error: `The library is full (${MAX_LIBRARY} images). Delete some first.` };

  let data: Buffer;
  let thumb: Buffer;
  let width: number;
  let height: number;
  try {
    const src = sharp(input.buffer, { limitInputPixels: 80_000_000, failOn: "error" });
    const meta = await src.metadata();
    if (!meta.format || !IMAGE_FORMATS.has(meta.format)) return { ok: false, error: `${input.filename}: use a JPG, PNG, WebP, GIF or AVIF image.` };
    const out = await src.clone().rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    data = out.data;
    width = out.info.width;
    height = out.info.height;
    thumb = await sharp(data).resize({ width: THUMB_WIDTH, withoutEnlargement: true }).webp({ quality: 70 }).toBuffer();
  } catch {
    return { ok: false, error: `${input.filename}: that file is not a readable image.` };
  }

  const id = randomUUID();
  const filename = input.filename.replace(/[\r\n]+/g, " ").trim().slice(0, 200) || "image";
  await exec(
    "INSERT INTO media (id, filename, mime, bytes, width, height, alt, note, data, thumb, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
    [id, filename, "image/webp", data.length, width, height, (input.alt ?? "").slice(0, 200), (input.note ?? "").slice(0, 400), data, thumb, sqlTime()],
  );
  await saveImageFiles([[mediaFile(id, "full"), data], [mediaFile(id, "thumb"), thumb]]);
  return { ok: true, media: toMedia({ id, filename, bytes: data.length, width, height, alt: input.alt ?? "", note: input.note ?? "", created_at: sqlTime() } as RowDataPacket) };
}

export async function getMedia(id: string): Promise<Media | null> {
  const rows = await query(`SELECT ${COLS} FROM media WHERE id = ? AND deleted_at IS NULL`, [id]);
  return rows[0] ? toMedia(rows[0]) : null;
}

const readFromDatabase = async (id: string, size: "full" | "thumb"): Promise<Buffer | null> =>
  (await query(`SELECT ${size === "thumb" ? "COALESCE(thumb, data)" : "data"} AS image FROM media WHERE id = ?`, [id]))[0]?.image ?? null;

/** The stored file (or its small copy), for serving. */
export async function readMediaFile(id: string, size: "full" | "thumb" = "full"): Promise<{ data: Buffer; mime: string; createdAt: string } | null> {
  const r = (await query("SELECT id, mime, created_at FROM media WHERE id = ? AND deleted_at IS NULL", [id]))[0];
  if (!r) return null;
  // An image without a small copy is served in full.
  const full = mediaFile(r.id, "full");
  const data = (await readImageFile(...(size === "thumb" ? [mediaFile(r.id, "thumb"), full] : [full]))) ?? (await readFromDatabase(r.id, size));
  if (!data) console.error("[images] file missing:", full);
  return data ? { data, mime: r.mime, createdAt: iso(r.created_at)! } : null;
}

/** What the image picker of the post editor needs, without working out where each image is used. */
export async function listLibrary(): Promise<Pick<Media, "url" | "alt" | "note" | "filename">[]> {
  const rows = await query("SELECT id, filename, alt, note FROM media WHERE deleted_at IS NULL ORDER BY created_at DESC");
  return rows.map((r) => ({ url: mediaUrl(r.id, r.filename), alt: r.alt, note: r.note, filename: r.filename }));
}

/** Library with where each image is used (cover, share image, inside a post's text, or the site-wide share image). */
export async function listMedia(filter: { unusedOnly?: boolean; query?: string } = {}): Promise<MediaWithUse[]> {
  const where = ["deleted_at IS NULL"];
  const args: unknown[] = [];
  const q = filter.query?.trim();
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
    where.push("(filename LIKE ? OR alt LIKE ? OR note LIKE ?)");
    args.push(like, like, like);
  }
  const [rows, posts, settings] = await Promise.all([
    query(`SELECT ${COLS} FROM media WHERE ${where.join(" AND ")} ORDER BY created_at DESC`, args),
    query("SELECT id, title, content, meta FROM posts WHERE deleted_at IS NULL"),
    readSettings(),
  ]);
  const list = rows.map((r) => {
    const m = toMedia(r);
    const usedIn = posts.filter((p) => `${p.content}${typeof p.meta === "string" ? p.meta : JSON.stringify(p.meta)}`.includes(`/media/${m.id}`)).map((p) => ({ id: p.id as string, title: p.title as string, href: `/admin/posts/${p.id}` }));
    if (settings.seo.ogImage.includes(`/media/${m.id}`)) usedIn.push({ id: "seo", title: "Site share image", href: "/admin/seo" });
    return { ...m, usedIn };
  });
  return filter.unusedOnly ? list.filter((m) => m.usedIn.length === 0) : list;
}

export async function updateMedia(id: string, patch: { alt?: string; note?: string; filename?: string }): Promise<MediaResult> {
  const sets: string[] = [];
  const args: unknown[] = [];
  const set = (col: string, value: string) => {
    sets.push(`${col} = ?`);
    args.push(value);
  };
  if (patch.alt !== undefined) set("alt", patch.alt.trim().slice(0, 200));
  if (patch.note !== undefined) set("note", patch.note.trim().slice(0, 400));
  if (patch.filename?.trim()) set("filename", patch.filename.replace(/[\r\n]+/g, " ").trim().slice(0, 200));
  if (sets.length) await exec(`UPDATE media SET ${sets.join(", ")} WHERE id = ? AND deleted_at IS NULL`, [...args, id]);
  const m = await getMedia(id);
  return m ? { ok: true, media: m } : { ok: false, error: "Image not found." };
}

/**
 * Moves the image to the Trash. Refuses while a post or the site settings still point at the image, because that would leave a broken picture.
 * A prompt the image was made from goes back to the queue.
 */
export async function deleteMedia(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const item = (await listMedia()).find((m) => m.id === id);
  if (!item) return { ok: false, error: "Image not found." };
  if (item.usedIn.length) return { ok: false, error: `Still used in: ${item.usedIn.map((p) => p.title).join(", ")}. Remove it there first.` };
  await exec("UPDATE image_prompts SET status='queue', media_id=NULL, uploaded_at=NULL, updated_at=? WHERE media_id=?", [sqlTime(), id]);
  await moveToTrash("media", id);
  return { ok: true };
}
