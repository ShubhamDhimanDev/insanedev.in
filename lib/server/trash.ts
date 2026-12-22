import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { bust } from "./cache";
import { exec, iso, query, sqlTime, transaction } from "./db";
import { mediaFile, referenceFile, removeImageFiles } from "./image-files";
import { purgeLead } from "./leads";
import { outreachCountedSince } from "./mail-limits";
import { freeSlug } from "./posts";
import { CHILDREN, idColumn } from "./soft-delete";
import { TRASH_TYPE_IDS, TRASH_TYPES, type TrashItem, type TrashType } from "@/lib/trash-types";

/** The Trash page: everything with a deleted_at. Claude's tools can put things here but not remove them for good. */

/**
 * Per type: what to show, and which rows to leave out. Something deleted together with its parent (a comment
 * with its post, say) is not listed: it is restored or removed with the parent.
 */
const LIST: Record<TrashType, { title: string; detail: string; also?: string }> = {
  posts: { title: "t.title", detail: "CONCAT('/blog/', t.slug)" },
  comments: {
    title: "t.name",
    detail: "LEFT(t.body, 200)",
    also: `NOT EXISTS (SELECT 1 FROM posts p WHERE p.id = t.post_id AND p.deleted_at = t.deleted_at)
      AND NOT EXISTS (SELECT 1 FROM comments c WHERE c.id = t.parent_id AND c.deleted_at = t.deleted_at)`,
  },
  leads: { title: "t.name", detail: "t.email" },
  media: { title: "t.filename", detail: "t.alt" },
  image_prompts: { title: "t.title", detail: "LEFT(t.prompt, 200)" },
  image_prompt_refs: { title: "t.filename", detail: "t.note", also: "NOT EXISTS (SELECT 1 FROM image_prompts p WHERE p.id = t.prompt_id AND p.deleted_at = t.deleted_at)" },
  social_posts: { title: "t.title", detail: "LEFT(t.body, 200)" },
  tasks: { title: "t.title", detail: "LEFT(t.details, 200)" },
  mail_queue: { title: "t.subject", detail: "JSON_UNQUOTE(JSON_EXTRACT(t.recipients, '$[0]'))" },
  // Rows without a recipient are what is left of a removed lead's outreach for a day (see purgeLead).
  sent_mail: { title: "t.subject", detail: "JSON_UNQUOTE(JSON_EXTRACT(t.recipients, '$[0]'))", also: "JSON_LENGTH(t.recipients) > 0" },
  suppressed: { title: "t.email", detail: "t.reason" },
};

const from = (type: TrashType) => `FROM ${type} t WHERE t.deleted_at IS NOT NULL${LIST[type].also ? ` AND ${LIST[type].also}` : ""}`;

export async function trashCounts(): Promise<Record<TrashType | "all", number>> {
  const rows = await query(TRASH_TYPE_IDS.map((t) => `SELECT '${t}' AS type, COUNT(*) AS n ${from(t)}`).join(" UNION ALL "));
  const out = Object.fromEntries(rows.map((r) => [r.type, Number(r.n)])) as Record<TrashType | "all", number>;
  out.all = rows.reduce((sum, r) => sum + Number(r.n), 0);
  return out;
}

/** Last deleted first. */
export async function listTrash(type: TrashType | undefined, limit: number, offset: number): Promise<TrashItem[]> {
  const select = (t: TrashType) => `SELECT '${t}' AS type, t.${idColumn(t)} AS id, ${LIST[t].title} AS title, ${LIST[t].detail} AS detail, t.deleted_at ${from(t)}`;
  const rows = await query(`SELECT * FROM (${(type ? [type] : TRASH_TYPE_IDS).map(select).join(" UNION ALL ")}) AS x ORDER BY x.deleted_at DESC, x.id LIMIT ? OFFSET ?`, [limit, offset]);
  return rows.map((r) => ({ type: r.type, id: r.id, title: r.title, detail: r.detail ?? "", deletedAt: iso(r.deleted_at)! }));
}

export type TrashResult = { ok: true; message: string } | { ok: false; error: string };

const readTrashed = async (type: TrashType, id: string): Promise<RowDataPacket | undefined> => (await query(`SELECT * FROM ${type} WHERE ${idColumn(type)} = ? AND deleted_at IS NOT NULL`, [id]))[0];
const gone: TrashResult = { ok: false, error: "That item is no longer in the Trash." };

/** Refreshes the public pages that show this type. */
function refreshSite(type: TrashType) {
  if (type === "posts") bust("posts", "comments");
  if (type === "comments") bust("comments");
}

export async function restoreFromTrash(type: TrashType, id: string): Promise<TrashResult> {
  const row = await readTrashed(type, id);
  if (!row) return gone;

  // A child cannot come back while what it belongs to is in the Trash.
  const inTrash = async (t: TrashType, parentId: string | null) => Boolean(parentId && (await readTrashed(t, parentId)));
  if (type === "comments" && (await inTrash("posts", row.post_id))) return { ok: false, error: "Its blog post is in the Trash. Restore the post first." };
  if (type === "comments" && (await inTrash("comments", row.parent_id))) return { ok: false, error: "It is a reply to a comment in the Trash. Restore that comment first." };
  if (type === "image_prompt_refs" && (await inTrash("image_prompts", row.prompt_id))) return { ok: false, error: "Its image prompt is in the Trash. Restore the prompt first." };

  const notes: string[] = [];
  const set = ["deleted_at = NULL"];
  const args: unknown[] = [];
  if (type === "posts") {
    const slug = await freeSlug(row.slug);
    if (slug !== row.slug) {
      set.push("slug = ?");
      args.push(slug);
      notes.push(`Another post now uses /blog/${row.slug}, so this one is at /blog/${slug}.`);
    }
    // Its time passed while it was in the Trash: do not let it go live by surprise.
    if (row.status === "scheduled" && row.published_at <= sqlTime()) {
      set.push("status = 'draft'");
      notes.push("Its publishing time has passed, so it is a draft now.");
    }
  }

  const child = CHILDREN[type];
  await transaction(async (run) => {
    await run(`UPDATE ${type} SET ${set.join(", ")} WHERE ${idColumn(type)} = ?`, [...args, id]);
    if (child) await run(`UPDATE ${child.table} SET deleted_at = NULL WHERE ${child.column} = ? AND deleted_at = ?`, [id, row.deleted_at]);
  });
  refreshSite(type);
  return { ok: true, message: [`${TRASH_TYPES[type].one} restored.`, ...notes].join(" ") };
}

/** Removes one item in the Trash for good, with everything that belongs to it (ON DELETE CASCADE). */
export async function deleteForever(type: TrashType, id: string): Promise<TrashResult> {
  const row = await readTrashed(type, id);
  if (!row) return gone;
  const files =
    type === "media" ? [mediaFile(id, "full"), mediaFile(id, "thumb")]
    : type === "image_prompt_refs" ? [referenceFile(id)]
    : type === "image_prompts" ? (await query("SELECT id FROM image_prompt_refs WHERE prompt_id = ?", [id])).map((r) => referenceFile(r.id))
    : [];
  if (type === "leads") await purgeLead(id);
  else {
    if (type === "sent_mail" && row.via === "outreach" && row.status === "sent" && row.at > outreachCountedSince()) {
      return { ok: false, error: "Sent in the last 24 hours, so it still counts towards the daily outreach limit. Try again tomorrow." };
    }
    await exec(`DELETE FROM ${type} WHERE ${idColumn(type)} = ? AND deleted_at IS NOT NULL`, [id]);
    await removeImageFiles(files).catch((err) => console.error("[images] could not delete a file:", (err as Error).message));
  }
  refreshSite(type);
  return { ok: true, message: `${TRASH_TYPES[type].one} deleted forever.` };
}
