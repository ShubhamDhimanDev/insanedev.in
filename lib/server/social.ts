import "server-only";
import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { exec, iso, query, sqlTime } from "./db";
import { moveToTrash } from "./soft-delete";
import { listPublishedPosts, readPost } from "./posts";
import { readSettings } from "./settings";
import {
  countFor,
  finalText,
  limitFor,
  platformOf,
  socialInputSchema,
  tagLink,
  SOCIAL_STATUSES,
  type PlatformId,
  type SocialPost,
  type SocialStatus,
} from "@/lib/social-types";
import { SITE } from "@/lib/site";

/** Everything about ready-to-copy social posts. The admin page and the MCP tools both go through here. */

const toPost = (r: RowDataPacket): SocialPost => ({
  id: r.id,
  platform: platformOf(r.platform).id,
  kind: r.kind,
  title: r.title,
  body: r.body,
  link: r.link ?? "",
  postId: r.post_id ?? null,
  status: r.status === "posted" ? "posted" : "draft",
  createdAt: iso(r.created_at)!,
  updatedAt: iso(r.updated_at)!,
  postedAt: iso(r.posted_at),
});

export type SocialResult = { ok: true; post: SocialPost; chars: number; limit: number } | { ok: false; error: string; fields?: Record<string, string> };

const zodFail = (e: { issues: { path: PropertyKey[]; message: string }[] }): SocialResult => {
  const fields: Record<string, string> = {};
  for (const i of e.issues) fields[String(i.path[0] ?? "form")] ??= i.message;
  const first = e.issues[0];
  return { ok: false, error: `${first.path.join(".") || "post"}: ${first.message}`, fields };
};

/** A published blog post's public address, or an error message. */
async function postLink(postId: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const p = await readPost({ id: postId });
  if (!p) return { ok: false, error: "postId: no blog post has that id." };
  if (p.status !== "published") return { ok: false, error: `postId: "${p.title}" is not published yet, so it has no public link. Publish it first.` };
  return { ok: true, url: `${SITE.url}/blog/${p.slug}` };
}

/** Check the finished text fits the platform. */
function fits(platform: PlatformId, body: string, link: string): { chars: number; limit: number; error?: string } {
  if (!link && body.includes("{link}")) return { chars: 0, limit: limitFor(platform), error: "body: the text has {link} but there is no link. Add a link, or remove {link}." };
  const chars = countFor(platform, finalText(body, link));
  const limit = limitFor(platform);
  return chars > limit
    ? { chars, limit, error: `body: ${chars} characters is over the ${limit} limit for ${platformOf(platform).label}. Shorten it.` }
    : { chars, limit };
}

export async function createSocialPost(raw: unknown): Promise<SocialResult> {
  const parsed = socialInputSchema.safeParse(raw);
  if (!parsed.success) return zodFail(parsed.error);
  const input = parsed.data;

  let link = input.link ?? "";
  let postId: string | null = null;
  if (input.postId) {
    const r = await postLink(input.postId);
    if (!r.ok) return { ok: false, error: r.error, fields: { postId: r.error } };
    postId = input.postId;
    if (!link) link = r.url;
  }
  link = tagLink(link, input.platform, input.kind);
  const size = fits(input.platform, input.body, link);
  if (size.error) return { ok: false, error: size.error, fields: { body: size.error } };

  const id = randomUUID();
  const now = sqlTime();
  await exec(
    "INSERT INTO social_posts (id, platform, kind, title, body, link, post_id, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)",
    [id, input.platform, input.kind, input.title, input.body, link, postId, now, now],
  );
  const post = await readSocialPost(id);
  return { ok: true, post: post!, chars: size.chars, limit: size.limit };
}

export async function updateSocialPost(id: string, patch: Record<string, unknown> & { status?: string }): Promise<SocialResult> {
  const cur = await readSocialPost(id);
  if (!cur) return { ok: false, error: "No social post has that id." };
  const status: SocialStatus = SOCIAL_STATUSES.find((s) => s === patch.status) ?? cur.status;
  const { status: _ignored, ...rest } = patch;
  void _ignored;

  const merged = { platform: cur.platform, kind: cur.kind, title: cur.title, body: cur.body, link: cur.link, postId: cur.postId ?? undefined, ...stripUndefined(rest) };
  const parsed = socialInputSchema.safeParse(merged);
  if (!parsed.success) return zodFail(parsed.error);
  const input = parsed.data;

  let link = input.link ?? "";
  let postId: string | null = input.postId ?? null;
  if (input.postId && input.postId !== cur.postId) {
    const r = await postLink(input.postId);
    if (!r.ok) return { ok: false, error: r.error, fields: { postId: r.error } };
    if (!patch.link) link = r.url;
  }
  if (!input.postId) postId = null;
  link = tagLink(link, input.platform, input.kind);
  const size = fits(input.platform, input.body, link);
  if (size.error) return { ok: false, error: size.error, fields: { body: size.error } };

  const now = sqlTime();
  await exec(
    "UPDATE social_posts SET platform=?, kind=?, title=?, body=?, link=?, post_id=?, status=?, updated_at=?, posted_at=? WHERE id=? AND deleted_at IS NULL",
    [input.platform, input.kind, input.title, input.body, link, postId, status, now, status === "posted" ? (cur.postedAt ? sqlTime(new Date(cur.postedAt)) : now) : null, id],
  );
  return { ok: true, post: (await readSocialPost(id))!, chars: size.chars, limit: size.limit };
}

const stripUndefined = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

export async function setSocialStatus(id: string, status: SocialStatus) {
  const now = sqlTime();
  await exec("UPDATE social_posts SET status=?, updated_at=?, posted_at=? WHERE id=? AND deleted_at IS NULL", [status, now, status === "posted" ? now : null, id]);
}

export const deleteSocialPost = (id: string): Promise<boolean> => moveToTrash("social_posts", id);

export async function readSocialPost(id: string): Promise<SocialPost | null> {
  const rows = await query<RowDataPacket>("SELECT * FROM social_posts WHERE id = ? AND deleted_at IS NULL", [id]);
  return rows[0] ? toPost(rows[0]) : null;
}

export async function listSocialPosts(filter: { status?: SocialStatus; platform?: string; limit: number; offset: number }): Promise<{ rows: SocialPost[]; total: number }> {
  const where = ["deleted_at IS NULL"];
  const args: unknown[] = [];
  if (filter.status) {
    where.push("status = ?");
    args.push(filter.status);
  }
  if (filter.platform) {
    where.push("platform = ?");
    args.push(filter.platform);
  }
  const w = `WHERE ${where.join(" AND ")}`;
  const [rows, total] = await Promise.all([
    query<RowDataPacket>(`SELECT * FROM social_posts ${w} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...args, Math.max(1, Math.min(filter.limit, 200)), Math.max(0, Math.trunc(filter.offset))]),
    query<RowDataPacket>(`SELECT COUNT(*) AS n FROM social_posts ${w}`, args),
  ]);
  return { total: Number(total[0]?.n ?? 0), rows: rows.map(toPost) };
}

export async function socialCounts(): Promise<Record<SocialStatus | "all", number>> {
  const rows = await query<RowDataPacket>("SELECT status, COUNT(*) AS n FROM social_posts WHERE deleted_at IS NULL GROUP BY status");
  const out = { draft: 0, posted: 0, all: 0 };
  for (const r of rows) {
    const n = Number(r.n);
    if (r.status === "posted") out.posted += n;
    else out.draft += n;
    out.all += n;
  }
  return out;
}

/** The addresses you share most, plus the newest published posts. For the admin quick-copy panel and the MCP tool. */
export async function shareLinks(postLimit = 8) {
  const [settings, posts] = await Promise.all([readSettings(), listPublishedPosts()]);
  return {
    site: SITE.url,
    email: SITE.email,
    linkedin: SITE.linkedin,
    github: SITE.github,
    booking: settings.booking.enabled && settings.booking.url ? { url: settings.booking.url, label: settings.booking.label } : null,
    posts: posts.slice(0, postLimit).map((p) => ({ id: p.id, title: p.title, excerpt: p.excerpt, tags: p.tags, url: `${SITE.url}/blog/${p.slug}`, publishedAt: p.publishedAt })),
  };
}
