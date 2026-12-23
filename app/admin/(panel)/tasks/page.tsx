import Link from "next/link";
import { createTaskAction, deleteTaskAction, setTaskStatusAction, updateTaskAction } from "../../actions";
import { AskClaude } from "../../_components/AskClaude";
import { ActionButton, Popup } from "../../_components/Popup";
import { Badge, day, PageHead, Pager, when } from "../../_components/bits";
import { AdminForm, SelectField, SubmitButton, TextArea, TextField } from "../../_components/ui";
import { isTaskOpen, ownerToday, TASK_PRIORITIES, TASK_STATUS_LABELS, TASK_STATUSES, TASK_VIEWS, taskViewLabel, type Task, type TaskStatus } from "@/lib/task-types";
import { requireAdmin } from "@/lib/server/auth";
import { listTasks, taskCounts } from "@/lib/server/tasks";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const PER_PAGE = 25;

const EXAMPLES = [
  "What are my tasks for today?",
  "Add a task: create InsaneDev profiles on X and Instagram, due Friday.",
  "Mark the social profiles task as completed.",
];

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

const StatusBadge = ({ t }: { t: Task }) => <Badge kind={t.status}>{TASK_STATUS_LABELS[t.status]}</Badge>;

const PriorityBadge = ({ t }: { t: Task }) => <Badge kind={`priority-${t.priority}`}>{cap(t.priority)}</Badge>;

/** When it is due, or when it was finished. */
function Due({ t, today }: { t: Task; today: string }) {
  if (t.completedAt) return <>Done {day(ownerToday(new Date(t.completedAt)))}</>;
  if (!t.dueOn) return <>No date</>;
  if (!isTaskOpen(t) || t.dueOn > today) return <>{day(t.dueOn)}</>;
  return t.dueOn === today ? <b>Today</b> : <b className="adm-overdue">Overdue, {day(t.dueOn)}</b>;
}

/** Every action for one task. In the row and again at the bottom of its popup. */
function Actions({ t }: { t: Task }) {
  const move = (status: TaskStatus, label: string, primary = false) => (
    <ActionButton action={setTaskStatusAction} fields={{ id: t.id, status }} className={`adm-row-btn ${primary ? "adm-row-btn-primary" : ""}`}>
      {label}
    </ActionButton>
  );
  return (
    <>
      {isTaskOpen(t) ? move("completed", "Complete", true) : move("pending", "Reopen")}
      {t.status === "pending" ? move("in_progress", "Start") : t.status === "on_hold" ? move("in_progress", "Resume") : null}
      <Popup label="Edit" title="Edit task" ariaLabel={`Edit “${t.title}”`}>
        <AdminForm action={updateTaskAction}>
          <input type="hidden" name="id" value={t.id} />
          <Fields t={t} />
          <div>
            <SubmitButton>Save changes</SubmitButton>
          </div>
        </AdminForm>
      </Popup>
      <ActionButton action={deleteTaskAction} fields={{ id: t.id }} ask={`Delete the task “${t.title}”? It goes to the Trash.`} className="adm-row-btn adm-row-btn-danger">
        Delete
      </ActionButton>
    </>
  );
}

function Details({ t, today }: { t: Task; today: string }) {
  return (
    <>
      <dl className="adm-facts">
        <dt>Status</dt>
        <dd>
          <StatusBadge t={t} />
        </dd>
        <dt>Priority</dt>
        <dd>
          <PriorityBadge t={t} />
        </dd>
        <dt>{t.completedAt ? "Finished" : "Due"}</dt>
        <dd>
          <Due t={t} today={today} />
        </dd>
        <dt>Added</dt>
        <dd>{when(t.createdAt)} UTC</dd>
      </dl>
      {t.details ? <p className="adm-pre">{t.details}</p> : <p className="text-muted">No details.</p>}
      <div className="adm-row-actions">
        <Actions t={t} />
      </div>
    </>
  );
}

function Row({ t, today, showStatus }: { t: Task; today: string; showStatus: boolean }) {
  return (
    <tr>
      <td>
        <div className="adm-row-title">
          <div>
            <b>{t.title}</b>
          </div>
        </div>
      </td>
      <td data-label="Priority">
        <PriorityBadge t={t} />
      </td>
      {showStatus ? (
        <td data-label="Status">
          <StatusBadge t={t} />
        </td>
      ) : null}
      <td data-label="Due" className="whitespace-nowrap text-muted">
        <Due t={t} today={today} />
      </td>
      <td className="adm-row-end">
        <div className="adm-row-actions">
          <Popup label="View" title={t.title} ariaLabel={`View “${t.title}”`}>
            <Details t={t} today={today} />
          </Popup>
          <Actions t={t} />
        </div>
      </td>
    </tr>
  );
}

/** The same fields for a new task and for editing one. */
function Fields({ t }: { t?: Task }) {
  return (
    <>
      <TextField name="title" label="Task" defaultValue={t?.title ?? ""} placeholder="Create InsaneDev profiles on X and Instagram" maxLength={200} />
      <TextArea name="details" label="Details (optional)" rows={5} defaultValue={t?.details ?? ""} maxLength={5000} hint="Steps, links or progress so far." />
      <TextField name="dueOn" label="Due date (optional)" type="date" defaultValue={t?.dueOn ?? ""} hint="A task without a date stays under Today until it is finished." />
      <SelectField name="priority" label="Priority" defaultValue={t?.priority ?? "normal"} options={TASK_PRIORITIES.map((p) => ({ value: p, label: cap(p) }))} />
      <SelectField name="status" label="Status" defaultValue={t?.status ?? "pending"} options={TASK_STATUSES.map((s) => ({ value: s, label: TASK_STATUS_LABELS[s] }))} />
    </>
  );
}

export default async function TasksPage({ searchParams }: PageProps<"/admin/tasks">) {
  await requireAdmin();
  const sp = await searchParams;
  const view = TASK_VIEWS.find((v) => v === sp.view) ?? "today";
  const askedPage = Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10);
  const page = askedPage >= 1 ? askedPage : 1;
  const [counts, { rows, total }] = await Promise.all([taskCounts(), listTasks({ view, limit: PER_PAGE, offset: (page - 1) * PER_PAGE })]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const today = ownerToday();
  const showStatus = view === "today" || view === "open" || view === "all";

  const href = (v: typeof view, n = 1) => {
    const q = new URLSearchParams();
    if (v !== "today") q.set("view", v);
    if (n > 1) q.set("page", String(n));
    return `/admin/tasks${q.size ? `?${q}` : ""}`;
  };

  return (
    <>
      <PageHead
        title="Tasks"
        actions={
          <>
            <AskClaude intro="Claude can add, list, change and finish tasks here for you." examples={EXAMPLES} />
            <Popup label="New task" title="New task" className="btn btn-primary btn-sm">
              <AdminForm action={createTaskAction}>
                <Fields />
                <div>
                  <SubmitButton>Save task</SubmitButton>
                </div>
              </AdminForm>
            </Popup>
          </>
        }
      >
        Your private to-do list. It is never shown on the site.
      </PageHead>

      <div className="adm-filters">
        <nav className="adm-tabs" aria-label="Filter tasks">
          {TASK_VIEWS.map((v) => (
            <Link key={v} href={href(v)} aria-current={view === v ? "page" : undefined}>
              {taskViewLabel(v)} <span className="opacity-70">{counts[v]}</span>
            </Link>
          ))}
        </nav>
      </div>

      <div className="adm-card adm-list">
        {rows.length === 0 ? (
          <p className="text-muted">
            {counts.all === 0 ? "No tasks yet. Add one, or ask Claude to." : view === "today" ? "Nothing left for today." : "No tasks here."}
          </p>
        ) : (
          <table className="adm-table adm-table-stack">
            <thead>
              <tr>
                <th>Task</th>
                <th>Priority</th>
                {showStatus ? <th>Status</th> : null}
                <th>Due</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <Row key={t.id} t={t} today={today} showStatus={showStatus} />
              ))}
            </tbody>
          </table>
        )}
        {pages > 1 ? <Pager page={page} pages={pages} total={total} perPage={PER_PAGE} href={(n) => href(view, n)} prev="← Previous" next="Next →" /> : null}
      </div>
    </>
  );
}
