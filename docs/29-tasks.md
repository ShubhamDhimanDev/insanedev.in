# 29. Tasks

`/admin/tasks` is your private to-do list. It is only in the admin panel and in the Claude (MCP) tools; nothing about it appears on the public site.

## The page

It opens on **All open**: every task that is not completed or cancelled. **Today** shows tasks that are pending or in progress and are overdue, due today, or have no date. The other tabs are one per status, and All (`?view=today`, `pending`, `in_progress`, `on_hold`, `completed`, `cancelled` or `all`). Each task is one row with its buttons: View, Complete (or Reopen), Start, Edit and Delete. "New task" and "Ask Claude" are at the top. Each row shows its priority (high red, normal amber, low green), and the list is sorted by priority (high first), then by due date.

A task has a title, optional details, a priority (high, normal, low), an optional due date and a status:

| Status | Meaning |
| --- | --- |
| pending | Not started |
| in_progress | Being worked on |
| on_hold | Waiting for something; not shown under Today |
| completed | Done; the date is kept |
| cancelled | Dropped |

"Today" follows India time (Asia/Kolkata).

## Claude tools (MCP)

`list_tasks` (today's tasks unless another view is asked for), `create_task`, `update_task` (status, title, details, priority, due date; only what is passed changes), `delete_task` (moves it to the [Trash](31-trash.md)). `site_overview` includes the number of tasks for today and open.

After a deploy that adds tools, refresh the connector in claude.ai so Claude sees them.

## Code map

Table `tasks` in `lib/server/schema.ts` (created automatically). Shared rules: `lib/task-types.ts`. Logic: `lib/server/tasks.ts`. Adding a status: `TASK_STATUSES` and `TASK_STATUS_LABELS`.
