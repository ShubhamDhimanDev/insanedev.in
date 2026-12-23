import "server-only";
import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { exec, iso, query, sqlTime } from "./db";
import { moveToTrash } from "./soft-delete";
import { ownerToday, TASK_PRIORITIES, TASK_STATUSES, taskSchema, type Task, type TaskStatus, type TaskView } from "@/lib/task-types";

/** Everything about the owner's tasks. The admin page and the MCP tools both go through here. */

const toTask = (r: RowDataPacket): Task => ({
  id: r.id,
  title: r.title,
  details: r.details,
  status: TASK_STATUSES.find((s) => s === r.status) ?? "pending",
  priority: TASK_PRIORITIES.find((p) => p === r.priority) ?? "normal",
  dueOn: r.due_on ? String(r.due_on).slice(0, 10) : null,
  createdAt: iso(r.created_at)!,
  updatedAt: iso(r.updated_at)!,
  completedAt: iso(r.completed_at),
});

export type TaskResult = { ok: true; task: Task } | { ok: false; error: string; fields?: Record<string, string> };

const zodFail = (e: { issues: { path: PropertyKey[]; message: string }[] }): TaskResult => {
  const fields: Record<string, string> = {};
  for (const i of e.issues) fields[String(i.path[0] ?? "form")] ??= i.message;
  const first = e.issues[0];
  return { ok: false, error: `${first.path.join(".") || "task"}: ${first.message}`, fields };
};
const notFound = { ok: false, error: "No task has that id." } as const;

export async function readTask(id: string): Promise<Task | null> {
  const rows = await query("SELECT * FROM tasks WHERE id = ? AND deleted_at IS NULL", [id]);
  return rows[0] ? toTask(rows[0]) : null;
}

export async function createTask(raw: unknown): Promise<TaskResult> {
  const parsed = taskSchema.safeParse(raw);
  if (!parsed.success) return zodFail(parsed.error);
  const v = parsed.data;
  const id = randomUUID();
  const now = sqlTime();
  await exec("INSERT INTO tasks (id, title, details, status, priority, due_on, created_at, updated_at, completed_at) VALUES (?,?,?,?,?,?,?,?,?)", [
    id,
    v.title,
    v.details ?? "",
    v.status ?? "pending",
    v.priority ?? "normal",
    v.dueOn || null,
    now,
    now,
    v.status === "completed" ? now : null,
  ]);
  return { ok: true, task: (await readTask(id))! };
}

/** Changes only the fields that are passed. dueOn "" removes the date. */
export async function updateTask(id: string, patch: Record<string, unknown>): Promise<TaskResult> {
  const parsed = taskSchema.partial().safeParse(patch);
  if (!parsed.success) return zodFail(parsed.error);
  const v = parsed.data;
  const now = sqlTime();
  const set: string[] = ["updated_at = ?"];
  const args: unknown[] = [now];
  const put = (column: string, value: unknown) => {
    set.push(`${column} = ?`);
    args.push(value);
  };
  if (v.title !== undefined) put("title", v.title);
  if (v.details !== undefined) put("details", v.details);
  if (v.priority !== undefined) put("priority", v.priority);
  if (v.dueOn !== undefined) put("due_on", v.dueOn || null);
  if (v.status !== undefined) {
    put("status", v.status);
    // Saving a completed task again keeps the day it was first finished.
    if (v.status === "completed") put("completed_at", (await readTask(id))?.completedAt?.replace("T", " ").replace("Z", "") ?? now);
    else put("completed_at", null);
  }
  await exec(`UPDATE tasks SET ${set.join(", ")} WHERE id = ? AND deleted_at IS NULL`, [...args, id]);
  const task = await readTask(id);
  return task ? { ok: true, task } : notFound;
}

export const deleteTask = (id: string): Promise<boolean> => moveToTrash("tasks", id);

const OPEN = "status NOT IN ('completed','cancelled')";
const TODAY = "status IN ('pending','in_progress') AND (due_on IS NULL OR due_on <= ?)";

function whereFor(view: TaskView): { sql: string; args: unknown[] } {
  if (view === "all") return { sql: "1 = 1", args: [] };
  if (view === "open") return { sql: OPEN, args: [] };
  if (view === "today") return { sql: TODAY, args: [ownerToday()] };
  return { sql: "status = ?", args: [view] };
}

/** Open tasks first, by priority and then due date (no date last); finished ones after, newest first. */
export async function listTasks(filter: { view: TaskView; search?: string; limit: number; offset: number }): Promise<{ rows: Task[]; total: number }> {
  const w = whereFor(filter.view);
  let sql = `deleted_at IS NULL AND ${w.sql}`;
  const args = [...w.args];
  const q = filter.search?.trim();
  if (q) {
    sql += " AND (title LIKE ? OR details LIKE ?)";
    const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
    args.push(like, like);
  }
  const order = `(${OPEN}) DESC, completed_at DESC, FIELD(priority, 'high', 'normal', 'low'), due_on IS NULL, due_on, created_at, id`;
  const [rows, total] = await Promise.all([
    query(`SELECT * FROM tasks WHERE ${sql} ORDER BY ${order} LIMIT ? OFFSET ?`, [...args, filter.limit, filter.offset]),
    query(`SELECT COUNT(*) AS n FROM tasks WHERE ${sql}`, args),
  ]);
  return { rows: rows.map(toTask), total: Number(total[0]?.n ?? 0) };
}

export async function taskCounts(): Promise<Record<TaskView, number>> {
  const out: Record<TaskView, number> = { today: 0, open: 0, pending: 0, in_progress: 0, on_hold: 0, completed: 0, cancelled: 0, all: 0 };
  const [rows, today] = await Promise.all([query("SELECT status, COUNT(*) AS n FROM tasks WHERE deleted_at IS NULL GROUP BY status"), query(`SELECT COUNT(*) AS n FROM tasks WHERE deleted_at IS NULL AND ${TODAY}`, [ownerToday()])]);
  for (const r of rows) {
    const status = r.status as TaskStatus;
    const n = Number(r.n);
    out[status] += n;
    out.all += n;
    if (status !== "completed" && status !== "cancelled") out.open += n;
  }
  out.today = Number(today[0]?.n ?? 0);
  return out;
}
