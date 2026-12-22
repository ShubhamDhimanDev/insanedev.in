import "server-only";
import { iso, query } from "./db";
import { ownerToday } from "@/lib/task-types";

/**
 * "Recent activity" on the Dashboard: what was added, sent, published or finished, newest first.
 * There is no activity table. It reads the dates each section already keeps, so it covers everything from
 * before this list existed, but not edits. Items in the Trash are left out.
 */

type Kind = { one: string; many: string; href: string; sql: string };

// Each SELECT gives: at (when), title (what). A row in a table can appear once per date it has.
const KINDS: Record<string, Kind> = {
  lead: { one: "New lead", many: "new leads", href: "/admin/leads", sql: "SELECT received_at AS at, name AS title FROM leads WHERE status <> 'spam' AND deleted_at IS NULL" },
  comment: { one: "New comment from", many: "new comments", href: "/admin/comments", sql: "SELECT created_at AS at, name AS title FROM comments WHERE is_admin = 0 AND status <> 'spam' AND deleted_at IS NULL" },
  mail_sent: { one: "Email sent", many: "emails sent", href: "/admin/email/sent", sql: "SELECT at, subject AS title FROM sent_mail WHERE status = 'sent' AND deleted_at IS NULL" },
  outreach: { one: "Outreach email written", many: "outreach emails written", href: "/admin/outreach", sql: "SELECT created_at AS at, subject AS title FROM mail_queue WHERE kind = 'outreach' AND deleted_at IS NULL" },
  post: { one: "Post published", many: "posts published", href: "/admin/posts", sql: "SELECT published_at AS at, title FROM posts WHERE status IN ('published', 'scheduled') AND published_at <= UTC_TIMESTAMP(3) AND deleted_at IS NULL" },
  social: { one: "Social post written", many: "social posts written", href: "/admin/social", sql: "SELECT created_at AS at, title FROM social_posts WHERE deleted_at IS NULL" },
  social_posted: { one: "Social post marked as posted", many: "social posts marked as posted", href: "/admin/social", sql: "SELECT posted_at AS at, title FROM social_posts WHERE posted_at IS NOT NULL AND deleted_at IS NULL" },
  prompt: { one: "Image prompt added", many: "image prompts added", href: "/admin/image-prompts?status=all", sql: "SELECT created_at AS at, title FROM image_prompts WHERE deleted_at IS NULL" },
  image: { one: "Image uploaded", many: "images uploaded", href: "/admin/image-prompts?status=uploaded", sql: "SELECT uploaded_at AS at, title FROM image_prompts WHERE uploaded_at IS NOT NULL AND deleted_at IS NULL" },
  task: { one: "Task added", many: "tasks added", href: "/admin/tasks?view=all", sql: "SELECT created_at AS at, title FROM tasks WHERE deleted_at IS NULL" },
  task_done: { one: "Task completed", many: "tasks completed", href: "/admin/tasks?view=completed", sql: "SELECT completed_at AS at, title FROM tasks WHERE completed_at IS NOT NULL AND deleted_at IS NULL" },
};

/** Rows read per section. More of one kind on one day than this shows as "60+". */
const PER_KIND = 60;

export type Activity = { key: string; text: string; detail: string; at: string; href: string };

export async function recentActivity(limit = 12): Promise<Activity[]> {
  const parts = Object.entries(KINDS).map(([kind, k]) => `(SELECT '${kind}' AS kind, x.at, x.title FROM (${k.sql}) AS x ORDER BY x.at DESC LIMIT ${PER_KIND})`);
  const rows = await query(`${parts.join(" UNION ALL ")} ORDER BY at DESC`);

  // The same kind of thing on the same day becomes one line, so 20 emails do not push everything else out.
  const groups = new Map<string, { kind: Kind; at: string; titles: string[] }>();
  for (const r of rows) {
    const at = iso(r.at)!;
    const key = `${r.kind}:${ownerToday(new Date(at))}`;
    const g = groups.get(key);
    if (g) g.titles.push(String(r.title));
    else groups.set(key, { kind: KINDS[r.kind], at, titles: [String(r.title)] });
  }
  return [...groups].slice(0, limit).map(([key, { kind, at, titles }]) => ({
    key,
    at,
    href: kind.href,
    text: titles.length === 1 ? kind.one : `${titles.length}${titles.length >= PER_KIND ? "+" : ""} ${kind.many}`,
    detail: titles.length <= 2 ? titles.join(", ") : `${titles.slice(0, 2).join(", ")} and ${titles.length - 2} more`,
  }));
}
