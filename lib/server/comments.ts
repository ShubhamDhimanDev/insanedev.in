import "server-only";
import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { bust } from "./cache";
import { exec, iso, query, sqlTime } from "./db";
import { sendCommentNotice } from "./mail";
import { readPost } from "./posts";
import { moveToTrash } from "./soft-delete";
import { readSettings } from "./settings";
import {
  cleanBody,
  cleanName,
  commentInputSchema,
  countLinks,
  MAX_LINKS,
  type CommentStatus,
  type PublicComment,
} from "@/lib/comments-types";
import { SITE } from "@/lib/site";

/** Everything about reader comments. The public API route and the admin panel both go through here. */

export type Comment = PublicComment & {
  postId: string;
  email: string;
  status: CommentStatus;
};
export type CommentRow = Comment & { postTitle: string; postSlug: string; parentName: string | null; parentBody: string | null };

const MIN_FILL_MS = 2500; // a person needs a few seconds to write; a script does not
const MAX_PENDING = 300; // stop taking comments if this many are waiting (a flood), until you clear them

const toComment = (r: RowDataPacket): Comment => ({
  id: r.id,
  postId: r.post_id,
  parentId: r.parent_id ?? null,
  createdAt: iso(r.created_at)!,
  name: r.name,
  email: r.email ?? "",
  body: r.body,
  status: r.status === "approved" || r.status === "spam" ? r.status : "pending",
  isAdmin: Boolean(r.is_admin),
});

export const toPublic = ({ id, parentId, name, body, createdAt, isAdmin }: Comment): PublicComment => ({ id, parentId, name, body, createdAt, isAdmin });

export type SubmitResult =
  | { ok: true; status: "approved" | "pending" }
  | { ok: false; code: "validation"; fields: Record<string, string> }
  | { ok: false; code: "closed" | "not-found" | "duplicate" | "busy" | "bad-parent"; error: string };

/** A visitor's comment. Validates, applies the moderation rules, stores it, tells you by email. */
export async function submitPublicComment(raw: unknown): Promise<SubmitResult> {
  const parsed = commentInputSchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0] ?? "form")] ??= i.message;
    return { ok: false, code: "validation", fields };
  }
  const input = parsed.data;

  // Bots: a filled honeypot or an instantly submitted form. Pretend it worked so they learn nothing; store nothing.
  if (input.website || (typeof input.elapsed === "number" && input.elapsed < MIN_FILL_MS)) return { ok: true, status: "pending" };

  const name = cleanName(input.name);
  const body = cleanBody(input.body);
  if (name.length < 2 || body.length < 3) return { ok: false, code: "validation", fields: { body: "Write a little more." } };
  if (name.toLowerCase() === SITE.name.toLowerCase()) return { ok: false, code: "validation", fields: { name: "Please use a different name." } };
  const links = countLinks(body) + countLinks(name);
  if (links > MAX_LINKS) return { ok: false, code: "validation", fields: { body: `Please keep it to ${MAX_LINKS} links at most.` } };

  const post = await readPost({ slug: input.slug });
  if (!post || post.status !== "published") return { ok: false, code: "not-found", error: "That post was not found." };
  if (!post.commentsEnabled) return { ok: false, code: "closed", error: "Comments are closed on this post." };

  let parentId: string | null = null;
  if (input.parentId) {
    const parent = (await query<RowDataPacket>("SELECT id, post_id, parent_id, status FROM comments WHERE id = ? AND deleted_at IS NULL", [input.parentId]))[0];
    if (!parent || parent.post_id !== post.id || parent.status !== "approved") return { ok: false, code: "bad-parent", error: "The comment you are replying to is no longer available." };
    parentId = parent.parent_id ?? parent.id; // replies stay one level deep: answering a reply joins its thread
  }

  // Comments in the Trash count too, so spam you deleted cannot simply be posted again.
  const dup = await query<RowDataPacket>("SELECT 1 FROM comments WHERE post_id = ? AND name = ? AND body = ? LIMIT 1", [post.id, name, body]);
  if (dup.length) return { ok: false, code: "duplicate", error: "You have already posted that comment." };
  const waiting = Number((await query<RowDataPacket>("SELECT COUNT(*) AS n FROM comments WHERE status = 'pending' AND deleted_at IS NULL"))[0]?.n ?? 0);
  if (waiting >= MAX_PENDING) return { ok: false, code: "busy", error: "Comments are paused for a moment. Please try again later." };

  const { comments } = await readSettings();
  const status: "approved" | "pending" = comments.moderation === "auto" && links === 0 ? "approved" : "pending";
  const id = randomUUID();
  await exec("INSERT INTO comments (id, post_id, parent_id, created_at, name, email, body, status, is_admin) VALUES (?,?,?,?,?,?,?,?,0)", [
    id,
    post.id,
    parentId,
    sqlTime(),
    name,
    input.email || null,
    body,
    status,
  ]);
  if (status === "approved") bust("comments");
  void sendCommentNotice({ postTitle: post.title, postSlug: post.slug, name, email: input.email, body, status, reply: Boolean(parentId) });
  return { ok: true, status };
}

/** Approved comments for a post, oldest first (the public page). */
export async function listApprovedComments(postId: string): Promise<PublicComment[]> {
  const rows = await query<RowDataPacket>("SELECT * FROM comments WHERE post_id = ? AND status = 'approved' AND deleted_at IS NULL ORDER BY created_at ASC LIMIT 500", [postId]);
  return rows.map((r) => toPublic(toComment(r)));
}

// --- admin ----------------------------------------------------------------------

export async function listComments(filter: { status?: CommentStatus; postId?: string; limit: number; offset: number }): Promise<{ rows: CommentRow[]; total: number }> {
  const where = ["c.deleted_at IS NULL"];
  const args: unknown[] = [];
  if (filter.status) {
    where.push("c.status = ?");
    args.push(filter.status);
  }
  if (filter.postId) {
    where.push("c.post_id = ?");
    args.push(filter.postId);
  }
  const w = `WHERE ${where.join(" AND ")}`;
  const [rows, total] = await Promise.all([
    query<RowDataPacket>(
      `SELECT c.*, p.title AS post_title, p.slug AS post_slug, pc.name AS parent_name, pc.body AS parent_body
       FROM comments c JOIN posts p ON p.id = c.post_id LEFT JOIN comments pc ON pc.id = c.parent_id
       ${w} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
      [...args, Math.max(1, Math.min(filter.limit, 200)), Math.max(0, Math.trunc(filter.offset))],
    ),
    query<RowDataPacket>(`SELECT COUNT(*) AS n FROM comments c ${w}`, args),
  ]);
  return {
    total: Number(total[0]?.n ?? 0),
    rows: rows.map((r) => ({ ...toComment(r), postTitle: r.post_title, postSlug: r.post_slug, parentName: r.parent_name ?? null, parentBody: r.parent_body ?? null })),
  };
}

export async function commentCounts(postId?: string): Promise<Record<CommentStatus | "all", number>> {
  const rows = await query<RowDataPacket>(`SELECT status, COUNT(*) AS n FROM comments WHERE deleted_at IS NULL${postId ? " AND post_id = ?" : ""} GROUP BY status`, postId ? [postId] : []);
  const out = { pending: 0, approved: 0, spam: 0, all: 0 };
  for (const r of rows) {
    const k = r.status as CommentStatus;
    if (k in out) out[k] = Number(r.n);
    out.all += Number(r.n);
  }
  return out;
}

export const pendingCommentCount = async () => Number((await query<RowDataPacket>("SELECT COUNT(*) AS n FROM comments WHERE status = 'pending' AND deleted_at IS NULL"))[0]?.n ?? 0);

export async function setCommentStatus(id: string, status: CommentStatus): Promise<boolean> {
  const res = await exec("UPDATE comments SET status = ? WHERE id = ? AND deleted_at IS NULL", [status, id]);
  bust("comments");
  return res.affectedRows > 0;
}

/** Moves the comment and its replies to the Trash. */
export async function deleteComment(id: string): Promise<boolean> {
  const moved = await moveToTrash("comments", id);
  bust("comments");
  return moved;
}

/** Your own reply, published at once. Replying to a comment that was waiting also approves it. */
export async function replyAsAdmin(parentId: string, rawBody: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const body = cleanBody(rawBody);
  if (body.length < 2) return { ok: false, error: "Write your reply first." };
  if (body.length > 2000) return { ok: false, error: "Keep the reply under 2,000 characters." };
  const parent = (await query<RowDataPacket>("SELECT id, post_id, parent_id FROM comments WHERE id = ? AND deleted_at IS NULL", [parentId]))[0];
  if (!parent) return { ok: false, error: "That comment no longer exists." };
  const top = parent.parent_id ?? parent.id;
  await exec("INSERT INTO comments (id, post_id, parent_id, created_at, name, email, body, status, is_admin) VALUES (?,?,?,?,?,NULL,?, 'approved', 1)", [
    randomUUID(),
    parent.post_id,
    top,
    sqlTime(),
    SITE.name,
    body,
  ]);
  await exec("UPDATE comments SET status = 'approved' WHERE id = ? AND status = 'pending'", [parentId]);
  bust("comments");
  return { ok: true };
}
