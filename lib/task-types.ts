import { z } from "zod";

/** The owner's private to-do list: shown only in the admin panel and through the MCP endpoint. */

export const TASK_STATUSES = ["pending", "in_progress", "on_hold", "completed", "cancelled"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
export const TASK_STATUS_LABELS: Record<TaskStatus, string> = { pending: "Pending", in_progress: "In progress", on_hold: "On hold", completed: "Completed", cancelled: "Cancelled" };

export const TASK_PRIORITIES = ["high", "normal", "low"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

/** "today" = pending or in progress, and overdue, due today or without a date. "open" = not completed or cancelled. */
export const TASK_VIEWS = ["open", "today", ...TASK_STATUSES, "all"] as const;
export type TaskView = (typeof TASK_VIEWS)[number];
export const taskViewLabel = (v: TaskView) => (v === "today" ? "Today" : v === "open" ? "All open" : v === "all" ? "All" : TASK_STATUS_LABELS[v]);

// No .default() here: update_task sends only what changes, and a default would reset the rest.
export const taskSchema = z.object({
  title: z.string().trim().min(1, "Write what needs to be done.").max(200).describe("What needs to be done, short and starting with a verb, e.g. \"Create InsaneDev profiles on X and Instagram\"."),
  details: z.string().trim().max(5000).optional().describe("Optional plain text: steps, links, progress so far. Replaces the current details."),
  status: z.enum(TASK_STATUSES).optional().describe("pending (not started), in_progress, on_hold (waiting for something), completed or cancelled."),
  priority: z.enum(TASK_PRIORITIES).optional(),
  dueOn: z
    .string()
    .trim()
    .refine((v) => v === "" || z.iso.date().safeParse(v).success, "Use a real date like 2026-12-31, or leave it empty.")
    .optional()
    .describe("Due date as YYYY-MM-DD in the owner's time zone (India). \"\" = no date; such a task counts as one for today until it is finished."),
});

export type Task = {
  id: string;
  title: string;
  details: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** YYYY-MM-DD */
  dueOn: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

export const isTaskOpen = (t: Pick<Task, "status">) => t.status !== "completed" && t.status !== "cancelled";

/** Today's date where the owner works (India), so "today" does not change at 05:30 in the morning. */
export const ownerToday = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
