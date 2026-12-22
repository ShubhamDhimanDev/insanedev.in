import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { RowDataPacket } from "mysql2/promise";
import { exec, iso, query, sqlTime } from "./db";
import { readImageFile, referenceFile, saveImageFiles } from "./image-files";
import { moveToTrash } from "./soft-delete";
import { addMedia, IMAGE_FORMATS, MAX_UPLOAD_BYTES, mediaUrl, type Media } from "./media";
import { slugify } from "@/lib/posts-types";
import { IMAGE_PROMPT_STATUSES, imagePromptSchema, imageUseOf, MAX_REFERENCES, type ImagePrompt, type ImagePromptStatus, type ImageUse, type OpenStatus, type ReferenceFile } from "@/lib/image-prompt-types";

/** Everything about image prompts. The admin page, the upload routes and the MCP tools all go through here. */

const SELECT = `SELECT ip.*, p.title AS post_title, m.filename AS m_filename, m.width AS m_width, m.height AS m_height
  FROM image_prompts ip LEFT JOIN posts p ON p.id = ip.post_id AND p.deleted_at IS NULL LEFT JOIN media m ON m.id = ip.media_id`;

const toPrompt = (r: RowDataPacket, referenceFiles: ReferenceFile[]): ImagePrompt => ({
  id: r.id,
  title: r.title,
  prompt: r.prompt,
  use: imageUseOf(r.used_for).id,
  size: r.size,
  alt: r.alt,
  note: r.note,
  references: r.reference_text,
  referenceFiles,
  status: IMAGE_PROMPT_STATUSES.find((s) => s === r.status) ?? "draft",
  post: r.post_title != null ? { id: r.post_id, title: r.post_title } : null,
  image: r.media_id ? { id: r.media_id, url: mediaUrl(r.media_id, r.m_filename), width: Number(r.m_width), height: Number(r.m_height) } : null,
  createdAt: iso(r.created_at)!,
  updatedAt: iso(r.updated_at)!,
  uploadedAt: iso(r.uploaded_at),
});

/** Adds each prompt's reference files (without their data). */
async function toPrompts(rows: RowDataPacket[]): Promise<ImagePrompt[]> {
  if (!rows.length) return [];
  const files = await query(`SELECT id, prompt_id, filename, note, width, height FROM image_prompt_refs WHERE prompt_id IN (${rows.map(() => "?").join(",")}) AND deleted_at IS NULL ORDER BY created_at, id`, rows.map((r) => r.id));
  return rows.map((r) =>
    toPrompt(
      r,
      files.filter((f) => f.prompt_id === r.id).map((f) => ({ id: f.id, filename: f.filename, note: f.note, width: Number(f.width), height: Number(f.height) })),
    ),
  );
}

export type ImagePromptResult = { ok: true; prompt: ImagePrompt } | { ok: false; error: string; fields?: Record<string, string> };

const zodFail = (e: { issues: { path: PropertyKey[]; message: string }[] }): ImagePromptResult => {
  const fields: Record<string, string> = {};
  for (const i of e.issues) fields[String(i.path[0] ?? "form")] ??= i.message;
  const first = e.issues[0];
  return { ok: false, error: `${first.path.join(".") || "prompt"}: ${first.message}`, fields };
};

async function checkPost(postId: string): Promise<ImagePromptResult | null> {
  if ((await query("SELECT 1 FROM posts WHERE id = ? AND deleted_at IS NULL", [postId])).length) return null;
  const error = "postId: no blog post has that id.";
  return { ok: false, error, fields: { postId: error } };
}

export async function readImagePrompt(id: string): Promise<ImagePrompt | null> {
  const rows = await query(`${SELECT} WHERE ip.id = ? AND ip.deleted_at IS NULL`, [id]);
  return (await toPrompts(rows))[0] ?? null;
}

export async function createImagePrompt(raw: unknown, status: OpenStatus): Promise<ImagePromptResult> {
  const parsed = imagePromptSchema.safeParse(raw);
  if (!parsed.success) return zodFail(parsed.error);
  const v = parsed.data;
  const postId = v.postId || null;
  if (postId) {
    const bad = await checkPost(postId);
    if (bad) return bad;
  }
  const id = randomUUID();
  const now = sqlTime();
  await exec("INSERT INTO image_prompts (id, title, prompt, used_for, size, alt, note, reference_text, post_id, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)", [
    id,
    v.title,
    v.prompt,
    v.use,
    v.size ?? imageUseOf(v.use).size,
    v.alt ?? "",
    v.note ?? "",
    v.references ?? "",
    postId,
    status,
    now,
    now,
  ]);
  return { ok: true, prompt: (await readImagePrompt(id))! };
}

/** Changes only the fields that are passed. postId "" removes the link to a post. */
export async function updateImagePrompt(id: string, patch: Record<string, unknown>): Promise<ImagePromptResult> {
  const cur = await readImagePrompt(id);
  if (!cur) return { ok: false, error: "No image prompt has that id." };
  const given = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
  const parsed = imagePromptSchema.safeParse({ title: cur.title, prompt: cur.prompt, use: cur.use, size: cur.size, alt: cur.alt, note: cur.note, references: cur.references, postId: cur.post?.id ?? "", ...given });
  if (!parsed.success) return zodFail(parsed.error);
  const v = parsed.data;
  const postId = v.postId || null;
  if (postId && postId !== cur.post?.id) {
    const bad = await checkPost(postId);
    if (bad) return bad;
  }
  await exec("UPDATE image_prompts SET title=?, prompt=?, used_for=?, size=?, alt=?, note=?, reference_text=?, post_id=?, updated_at=? WHERE id=?", [v.title, v.prompt, v.use, v.size, v.alt ?? "", v.note ?? "", v.references ?? "", postId, sqlTime(), id]);
  return { ok: true, prompt: (await readImagePrompt(id))! };
}

/** Back to draft or queue. The image, if there was one, stays in the library but is no longer tied to this prompt. */
export async function setImagePromptStatus(id: string, status: OpenStatus): Promise<ImagePromptResult> {
  await exec("UPDATE image_prompts SET status=?, media_id=NULL, uploaded_at=NULL, updated_at=? WHERE id=? AND deleted_at IS NULL", [status, sqlTime(), id]);
  const prompt = await readImagePrompt(id);
  return prompt ? { ok: true, prompt } : { ok: false, error: "No image prompt has that id." };
}

/** Ties a library image to a prompt and marks it uploaded. */
export async function attachImage(id: string, mediaId: string): Promise<ImagePromptResult> {
  if (!(await query("SELECT 1 FROM media WHERE id = ? AND deleted_at IS NULL", [mediaId])).length) return { ok: false, error: "No library image has that id. See list_media." };
  const now = sqlTime();
  await exec("UPDATE image_prompts SET status='uploaded', media_id=?, uploaded_at=?, updated_at=? WHERE id=? AND deleted_at IS NULL", [mediaId, now, now, id]);
  const prompt = await readImagePrompt(id);
  if (!prompt) return { ok: false, error: "No image prompt has that id." };
  return { ok: true, prompt };
}

export type UploadResult = { ok: true; media: Media; prompt: ImagePrompt | null } | { ok: false; error: string };

/** Adds an image to the library and, when it was made from a prompt, files it under that prompt. */
export async function uploadImage(input: { buffer: Buffer; filename: string; alt?: string; note?: string; promptId?: string }): Promise<UploadResult> {
  const { promptId, ...file } = input;
  if (!promptId) {
    const r = await addMedia(file);
    return r.ok ? { ...r, prompt: null } : r;
  }
  const prompt = await readImagePrompt(promptId);
  if (!prompt) return { ok: false, error: "That image prompt no longer exists." };
  const added = await addMedia({ ...file, alt: file.alt || prompt.alt, note: file.note || prompt.note || `${prompt.title} (${imageUseOf(prompt.use).label})` });
  if (!added.ok) return added;
  const linked = await attachImage(promptId, added.media.id);
  return linked.ok ? { ok: true, media: added.media, prompt: linked.prompt } : linked;
}

export type ReferenceResult = { ok: true; prompt: ImagePrompt } | { ok: false; error: string };

/** Keeps a reference picture as a PNG, which every image generator takes and which keeps a logo's transparency. */
export async function addReference(input: { buffer: Buffer; filename: string; note?: string; promptId: string }): Promise<ReferenceResult> {
  const prompt = await readImagePrompt(input.promptId);
  if (!prompt) return { ok: false, error: "That image prompt no longer exists." };
  if (prompt.referenceFiles.length >= MAX_REFERENCES) return { ok: false, error: `A prompt can have ${MAX_REFERENCES} reference images. Remove one first.` };
  if (!input.buffer.length) return { ok: false, error: "The file is empty." };
  if (input.buffer.length > MAX_UPLOAD_BYTES) return { ok: false, error: `Larger than ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.` };

  let out: { data: Buffer; info: { width: number; height: number } };
  try {
    const src = sharp(input.buffer, { limitInputPixels: 80_000_000, failOn: "error" });
    const { format } = await src.metadata();
    if (!format || !IMAGE_FORMATS.has(format)) return { ok: false, error: "Use a JPG, PNG, WebP, GIF or AVIF image." };
    out = await src.rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).png().toBuffer({ resolveWithObject: true });
  } catch {
    return { ok: false, error: "That file is not a readable image." };
  }
  const name = slugify(input.filename.replace(/\.[^.]+$/, "")).slice(0, 90) || "reference";
  const id = randomUUID();
  await exec("INSERT INTO image_prompt_refs (id, prompt_id, filename, note, width, height, data, created_at) VALUES (?,?,?,?,?,?,?,?)", [
    id,
    prompt.id,
    `${name}.png`,
    (input.note ?? "").trim().slice(0, 400),
    out.info.width,
    out.info.height,
    out.data,
    sqlTime(),
  ]);
  await saveImageFiles([[referenceFile(id), out.data]]);
  return { ok: true, prompt: (await readImagePrompt(prompt.id))! };
}

export async function readReferenceFile(id: string): Promise<{ data: Buffer; filename: string } | null> {
  const r = (await query("SELECT id, filename FROM image_prompt_refs WHERE id = ? AND deleted_at IS NULL", [id]))[0];
  if (!r) return null;
  const data = (await readImageFile(referenceFile(r.id))) ?? ((await query("SELECT data FROM image_prompt_refs WHERE id = ?", [r.id]))[0]?.data as Buffer | null);
  return data ? { data, filename: r.filename } : null;
}

export const deleteReference = (id: string): Promise<boolean> => moveToTrash("image_prompt_refs", id);

/** Moves the prompt and its reference files to the Trash. */
export const deleteImagePrompt = (id: string): Promise<boolean> => moveToTrash("image_prompts", id);

export async function listImagePrompts(filter: { status?: ImagePromptStatus; use?: ImageUse; postId?: string; limit: number; offset: number }): Promise<{ rows: ImagePrompt[]; total: number }> {
  const where = ["ip.deleted_at IS NULL"];
  const args: unknown[] = [];
  const add = (col: string, v: string | undefined) => {
    if (!v) return;
    where.push(`ip.${col} = ?`);
    args.push(v);
  };
  add("status", filter.status);
  add("used_for", filter.use);
  add("post_id", filter.postId);
  const w = `WHERE ${where.join(" AND ")}`;
  const [rows, total] = await Promise.all([
    query(`${SELECT} ${w} ORDER BY ip.created_at DESC, ip.id LIMIT ? OFFSET ?`, [...args, filter.limit, filter.offset]),
    query(`SELECT COUNT(*) AS n FROM image_prompts ip ${w}`, args),
  ]);
  return { rows: await toPrompts(rows), total: Number(total[0]?.n ?? 0) };
}

export async function imagePromptCounts(): Promise<Record<ImagePromptStatus | "all", number>> {
  const out = { draft: 0, queue: 0, uploaded: 0, all: 0 };
  for (const r of await query("SELECT status, COUNT(*) AS n FROM image_prompts WHERE deleted_at IS NULL GROUP BY status")) {
    const s = IMAGE_PROMPT_STATUSES.find((x) => x === r.status);
    if (s) out[s] = Number(r.n);
    out.all += Number(r.n);
  }
  return out;
}
