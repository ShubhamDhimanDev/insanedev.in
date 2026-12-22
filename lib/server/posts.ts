import "server-only";
import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { bust } from "./cache";
import { exec, fromJson, iso, query, sqlTime } from "./db";
import { moveToTrash } from "./soft-delete";
import { postInputSchema, slugify, summarize, wordCount, type Post, type PostInput, type PostSummary } from "@/lib/posts-types";

export type PostResult = { ok: true; post: Post } | { ok: false; error: string; fields?: Record<string, string> };

/** Fields without their own column live together in the `meta` JSON column. */
type Meta = Pick<Post, "takeaways" | "faq" | "tags" | "coverImage" | "coverAlt" | "seoTitle" | "seoDescription" | "canonical" | "ogImage" | "noindex" | "commentsEnabled">;

function toPost(r: RowDataPacket): Post {
  const m = fromJson<Partial<Meta>>(r.meta, {});
  return {
    id: r.id,
    slug: r.slug,
    status: r.status === "published" || r.status === "scheduled" ? r.status : "draft",
    title: r.title,
    excerpt: r.excerpt,
    content: r.content,
    takeaways: m.takeaways ?? [],
    faq: m.faq ?? [],
    tags: m.tags ?? [],
    coverImage: m.coverImage ?? "",
    coverAlt: m.coverAlt ?? "",
    seoTitle: m.seoTitle ?? "",
    seoDescription: m.seoDescription ?? "",
    canonical: m.canonical ?? "",
    ogImage: m.ogImage ?? "",
    noindex: m.noindex ?? false,
    commentsEnabled: m.commentsEnabled ?? true,
    publishedAt: iso(r.published_at),
    createdAt: iso(r.created_at)!,
    updatedAt: iso(r.updated_at)!,
  };
}

const metaOf = (p: Pick<Post, keyof Meta>): Meta => ({
  takeaways: p.takeaways,
  faq: p.faq,
  tags: p.tags,
  coverImage: p.coverImage,
  coverAlt: p.coverAlt,
  seoTitle: p.seoTitle,
  seoDescription: p.seoDescription,
  canonical: p.canonical,
  ogImage: p.ogImage,
  noindex: p.noindex,
  commentsEnabled: p.commentsEnabled,
});

const isDuplicate = (e: unknown) => (e as { code?: string })?.code === "ER_DUP_ENTRY";
const slugTaken = (): Extract<PostResult, { ok: false }> => ({
  ok: false,
  error: "slug: Another post already uses this slug.",
  fields: { slug: "Another post already uses this slug." },
});

export async function listPosts(filter: { status?: "draft" | "scheduled" | "published"; query?: string } = {}): Promise<PostSummary[]> {
  const where = ["deleted_at IS NULL"];
  const args: unknown[] = [];
  if (filter.status) {
    where.push("status = ?");
    args.push(filter.status);
  }
  const q = filter.query?.trim();
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
    where.push("(title LIKE ? OR excerpt LIKE ? OR CAST(JSON_EXTRACT(meta, '$.tags') AS CHAR) LIKE ?)");
    args.push(like, like, like);
  }
  // The text itself is read only for a post whose words were never counted, and then the count is saved.
  const rows = await query(
    `SELECT id, slug, status, title, excerpt, meta, published_at, created_at, updated_at, words, IF(words IS NULL, content, '') AS content
     FROM posts WHERE ${where.join(" AND ")} ORDER BY COALESCE(published_at, updated_at) DESC`,
    args,
  );
  for (const r of rows) {
    if (r.words !== null) continue;
    r.words = wordCount(r.content);
    await exec("UPDATE posts SET words = ? WHERE id = ? AND words IS NULL", [r.words, r.id]);
  }
  return rows.map((r) => summarize(toPost(r), Number(r.words)));
}

export async function listPublishedPosts(): Promise<PostSummary[]> {
  return listPosts({ status: "published" });
}

export async function readPost(by: { id: string } | { slug: string }): Promise<Post | null> {
  const rows = await query("id" in by ? "SELECT * FROM posts WHERE id = ? AND deleted_at IS NULL" : "SELECT * FROM posts WHERE live_slug = ?", ["id" in by ? by.id : by.slug]);
  return rows[0] ? toPost(rows[0]) : null;
}

/** Full text of every published post (for llms-full.txt and the audit). */
export async function readPublishedPosts(): Promise<Post[]> {
  return (await query("SELECT * FROM posts WHERE status = 'published' AND deleted_at IS NULL ORDER BY published_at DESC")).map(toPost);
}

function zodFail(error: import("zod").ZodError): Extract<PostResult, { ok: false }> {
  const fields: Record<string, string> = {};
  for (const i of error.issues) fields[String(i.path[0] ?? "form")] ??= i.message;
  const first = error.issues[0];
  return { ok: false, error: `${first.path.join(".") || "post"}: ${first.message}`, fields };
}

/** A bare date (2026-12-25) means 09:00 UTC that day, which is mid-afternoon in India. */
const parseWhen = (s: string) => Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T09:00:00Z` : s);

/** Published: backdating is fine, the future is not. Scheduled: must be in the future. Draft: leave as is. */
function resolvePublishedAt(input: PostInput, previous: string | null): { ok: true; at: string | null } | { ok: false; error: string } {
  const now = Date.now();
  const wanted = input.publishedAt ? parseWhen(input.publishedAt) : NaN;
  if (input.status === "scheduled") {
    if (Number.isNaN(wanted) || wanted <= now) return { ok: false, error: "publishedAt: Pick a date and time in the future for a scheduled post, or publish it now." };
    return { ok: true, at: new Date(wanted).toISOString() };
  }
  if (input.status !== "published") return { ok: true, at: previous };
  if (!Number.isNaN(wanted)) return { ok: true, at: new Date(Math.min(wanted, now)).toISOString() };
  // Publishing a post that was scheduled for later: it goes live now.
  return { ok: true, at: previous && Date.parse(previous) <= now ? previous : new Date(now).toISOString() };
}

export async function freeSlug(base: string): Promise<string> {
  const rows = await query("SELECT live_slug AS slug FROM posts WHERE live_slug = ? OR live_slug LIKE ?", [base, `${base}-%`]);
  const taken = new Set(rows.map((r) => r.slug as string));
  if (!taken.has(base)) return base;
  for (let n = 2; n < 100; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
  return `${base}-${randomUUID().slice(0, 6)}`;
}

export async function createPost(raw: unknown): Promise<PostResult> {
  const parsed = postInputSchema.safeParse(raw);
  if (!parsed.success) return zodFail(parsed.error);
  const input = parsed.data;
  if (!input.slug && !slugify(input.title)) return { ok: false, error: "slug: Add a slug (the title has no usable letters).", fields: { slug: "Add a slug." } };

  const when = resolvePublishedAt(input, null);
  if (!when.ok) return { ok: false, error: when.error, fields: { publishedAt: when.error.replace(/^publishedAt: /, "") } };

  const now = new Date().toISOString();
  const post: Post = {
    ...input,
    id: randomUUID(),
    slug: input.slug ?? (await freeSlug(slugify(input.title))),
    publishedAt: when.at,
    createdAt: now,
    updatedAt: now,
  };
  try {
    await exec(
      "INSERT INTO posts (id, slug, status, title, excerpt, content, meta, words, published_at, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
      [post.id, post.slug, post.status, post.title, post.excerpt, post.content, JSON.stringify(metaOf(post)), wordCount(post.content), post.publishedAt ? sqlTime(post.publishedAt) : null, sqlTime(now), sqlTime(now)],
    );
  } catch (e) {
    if (isDuplicate(e)) return slugTaken();
    throw e;
  }
  bust("posts");
  return { ok: true, post };
}

/** `patch` may contain only the fields to change. */
export async function updatePost(id: string, patch: Record<string, unknown>): Promise<PostResult> {
  const existing = await readPost({ id });
  if (!existing) return { ok: false, error: "Post not found." };

  const { id: _id, createdAt: _c, updatedAt: _u, publishedAt: prevPub, ...current } = existing;
  void _id;
  void _c;
  void _u;
  const parsed = postInputSchema.safeParse({ ...current, publishedAt: "", ...patch });
  if (!parsed.success) return zodFail(parsed.error);
  const input = parsed.data;
  // The form always sends the date field; Claude's partial updates may not, so fall back to the saved one.
  const wanted = "publishedAt" in patch && input.publishedAt ? input : { ...input, publishedAt: input.status === "scheduled" && prevPub ? prevPub : input.publishedAt };
  const when = resolvePublishedAt(wanted, prevPub);
  if (!when.ok) return { ok: false, error: when.error, fields: { publishedAt: when.error.replace(/^publishedAt: /, "") } };

  const post: Post = {
    ...input,
    id,
    slug: input.slug ?? current.slug,
    publishedAt: when.at,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  try {
    await exec(
      "UPDATE posts SET slug=?, status=?, title=?, excerpt=?, content=?, meta=?, words=?, published_at=?, updated_at=? WHERE id=? AND deleted_at IS NULL",
      [post.slug, post.status, post.title, post.excerpt, post.content, JSON.stringify(metaOf(post)), wordCount(post.content), post.publishedAt ? sqlTime(post.publishedAt) : null, sqlTime(post.updatedAt), id],
    );
  } catch (e) {
    if (isDuplicate(e)) return slugTaken();
    throw e;
  }
  bust("posts");
  return { ok: true, post };
}

/**
 * Makes every scheduled post whose time has come public. Called by the cron endpoint
 * (app/api/cron/publish-due/route.ts). Returns the posts it published.
 */
export async function publishDuePosts(): Promise<{ id: string; slug: string; title: string }[]> {
  const due = await query("SELECT id, slug, title FROM posts WHERE status = 'scheduled' AND published_at <= ? AND deleted_at IS NULL", [sqlTime()]);
  if (!due.length) return [];
  await exec("UPDATE posts SET status = 'published', updated_at = ? WHERE status = 'scheduled' AND published_at <= ? AND deleted_at IS NULL", [sqlTime(), sqlTime()]);
  bust("posts");
  return due.map((r) => ({ id: r.id as string, slug: r.slug as string, title: r.title as string }));
}

/** Moves the post and its comments to the Trash. */
export async function deletePost(id: string): Promise<boolean> {
  const moved = await moveToTrash("posts", id);
  if (moved) bust("posts", "comments");
  return moved;
}
