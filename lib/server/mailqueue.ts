import "server-only";
import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { exec, fromJson, iso, query, sqlTime } from "./db";
import { SITE } from "@/lib/site";
import { mailEnding, outreachLeftToday, sendEmail, sendEmailSchema, type SendExtras } from "./mail";
import { getMailPolicy, getSmtpView } from "./smtp";
import { moveToTrash } from "./soft-delete";
import { blockedAmong } from "./suppression";

/**
 * Emails written by Claude wait here until you approve them, unless you turned automatic sending on for
 * that kind (SMTP page). First-contact emails are approved on the Outreach page or by telling Claude to
 * send them after it showed them to you (reviewOutreach, then sendReviewed); replies on the Email page. This is the safety net between an AI and your
 * reputation: nothing leaves your address that you have not either read or pre-approved.
 */

export type QueuedMail = {
  id: string;
  createdAt: string;
  kind: "outreach" | "reply";
  to: string[];
  cc: string[];
  replyTo?: string;
  subject: string;
  body: string;
  leadId?: string;
  leadName?: string;
  inReplyTo?: string;
  references: string[];
  status: "pending" | "sent" | "discarded" | "failed";
  error?: string;
  /** When it was sent or discarded. */
  decidedAt?: string;
  archivedAt?: string;
};

function toQueued(r: RowDataPacket): QueuedMail {
  return {
    id: r.id,
    createdAt: iso(r.created_at)!,
    kind: r.kind === "reply" ? "reply" : "outreach",
    to: fromJson<string[]>(r.recipients, []),
    cc: fromJson<string[]>(r.cc, []),
    replyTo: r.reply_to ?? undefined,
    subject: r.subject,
    body: r.body,
    leadId: r.lead_id ?? undefined,
    leadName: r.lead_name ?? undefined,
    inReplyTo: r.in_reply_to ?? undefined,
    references: fromJson<string[]>(r.refs, []),
    status: r.status,
    error: r.error ?? undefined,
    decidedAt: iso(r.decided_at) ?? undefined,
    archivedAt: iso(r.archived_at) ?? undefined,
  };
}

/** Waiting = not sent, not discarded, not archived, not in the Trash. Only these can be sent. */
const WAITING = "q.status = 'pending' AND q.archived_at IS NULL AND q.deleted_at IS NULL";
/** Sending order. Emails from before the column existed have no number and sort first, oldest first. */
const IN_ORDER = "q.send_order, q.created_at, q.id";
const NEXT_ORDER = "SELECT COALESCE(MAX(send_order), 0) + 1 FROM mail_queue";
const SELECT = "SELECT q.*, l.name AS lead_name FROM mail_queue q LEFT JOIN leads l ON l.id = q.lead_id AND l.deleted_at IS NULL";

/** Emails waiting to be sent, in sending order. */
export async function listWaiting(kind?: QueuedMail["kind"]): Promise<QueuedMail[]> {
  const rows = await query<RowDataPacket>(`${SELECT} WHERE ${WAITING}${kind ? " AND q.kind = ?" : ""} ORDER BY ${IN_ORDER} LIMIT 200`, kind ? [kind] : []);
  return rows.map(toQueued);
}

export const pendingCount = async () => Number((await query<RowDataPacket>(`SELECT COUNT(*) AS n FROM mail_queue q WHERE ${WAITING}`))[0]?.n ?? 0);

export async function getQueued(id: string): Promise<QueuedMail | null> {
  const row = (await query<RowDataPacket>(`${SELECT} WHERE q.id = ? AND q.deleted_at IS NULL`, [id]))[0];
  return row ? toQueued(row) : null;
}

// --- the Outreach page ---------------------------------------------------------

export const OUTREACH_VIEWS = ["current", "waiting", "sent", "archived"] as const;
export type OutreachView = (typeof OUTREACH_VIEWS)[number];

// Emails discarded before archiving existed are shown with the archived ones.
const ARCHIVED = "(q.archived_at IS NOT NULL OR q.status = 'discarded')";
const VIEW_SQL: Record<OutreachView, string> = {
  current: `NOT ${ARCHIVED}`,
  waiting: WAITING,
  sent: "q.status = 'sent' AND q.archived_at IS NULL",
  archived: ARCHIVED,
};

export async function outreachCounts(): Promise<Record<OutreachView, number>> {
  const sums = OUTREACH_VIEWS.map((v) => `COALESCE(SUM(${VIEW_SQL[v]}), 0) AS \`${v}\``).join(", ");
  const r = (await query<RowDataPacket>(`SELECT ${sums} FROM mail_queue q WHERE q.kind = 'outreach' AND q.deleted_at IS NULL`))[0];
  return { current: Number(r.current), waiting: Number(r.waiting), sent: Number(r.sent), archived: Number(r.archived) };
}

/** One page of first-contact emails: the waiting ones first, in sending order, then the rest, newest first. */
export async function listOutreach(view: OutreachView, limit: number, offset: number): Promise<QueuedMail[]> {
  const rows = await query<RowDataPacket>(
    `${SELECT} WHERE q.kind = 'outreach' AND q.deleted_at IS NULL AND ${VIEW_SQL[view]}
     ORDER BY (${WAITING}) DESC, IF(${WAITING}, q.send_order, NULL), IF(${WAITING}, q.created_at, NULL), COALESCE(q.decided_at, q.created_at) DESC, q.id
     LIMIT ? OFFSET ?`,
    [limit, offset],
  );
  return rows.map(toQueued);
}

/** Moves a waiting outreach email one place earlier or later in the sending order. */
export async function moveOutreach(id: string, by: -1 | 1): Promise<void> {
  const ids = (await query<RowDataPacket>(`SELECT q.id FROM mail_queue q WHERE q.kind = 'outreach' AND ${WAITING} ORDER BY ${IN_ORDER}`)).map((r) => r.id as string);
  const from = ids.indexOf(id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];
  await exec("UPDATE mail_queue SET send_order = FIELD(id, ?) WHERE id IN (?)", [ids, ids]);
}

export async function editQueued(id: string, raw: { subject: string; body: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = sendEmailSchema.pick({ subject: true, body: true }).safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const r = await exec("UPDATE mail_queue SET subject = ?, body = ? WHERE id = ? AND status = 'pending' AND deleted_at IS NULL", [parsed.data.subject, parsed.data.body, id]);
  return r.affectedRows ? { ok: true } : { ok: false, error: "That message was already handled." };
}

/** Takes an email off the list without losing it. A waiting one can no longer be sent until you restore it. */
export async function archiveQueued(id: string): Promise<void> {
  await exec("UPDATE mail_queue SET archived_at = ? WHERE id = ? AND archived_at IS NULL", [sqlTime(), id]);
}

/** Back on the list. One that was not sent joins the end of the sending order. */
export async function restoreQueued(id: string): Promise<void> {
  const next = Number((await query<RowDataPacket>(`SELECT (${NEXT_ORDER}) AS n`))[0].n);
  await exec("UPDATE mail_queue SET send_order = ?, status = 'pending', decided_at = NULL, archived_at = NULL WHERE id = ? AND status IN ('pending', 'discarded')", [next, id]);
  await exec("UPDATE mail_queue SET archived_at = NULL WHERE id = ?", [id]);
}

/** Moves the row to the Trash, where it cannot be sent. The record of a delivered email stays under Sent mail. */
export async function deleteQueued(id: string): Promise<void> {
  await moveToTrash("mail_queue", id);
}

/**
 * What Claude's send_email and reply tools call. Sends straight away only if you allowed that for this kind
 * of email; otherwise the message is queued for approval. Validation (addresses, do-not-contact, limits)
 * happens up front either way, so a message that could never be sent is not queued.
 */
export async function submitFromClaude(
  raw: unknown,
  extras: SendExtras = {},
): Promise<{ ok: true; queued: true; id: string } | { ok: true; queued: false; to: string[]; subject: string } | { ok: false; error: string }> {
  const parsed = sendEmailSchema.safeParse(raw);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: `${i.path.join(".") || "email"}: ${i.message}` };
  }
  const m = parsed.data;
  if (!m.kind) return { ok: false, error: 'kind: Say what this is: "outreach" (first contact) or "reply" (answering someone who wrote to us).' };

  const blocked = await blockedAmong([...m.to, ...m.cc]);
  if (blocked.length) return { ok: false, error: `Not sent: ${blocked.join(", ")} ${blocked.length > 1 ? "are" : "is"} on the do-not-contact list.` };

  const policy = await getMailPolicy();
  if (m.kind === "reply" ? policy.autoReplies : policy.autoOutreach) {
    const r = await sendEmail(m, "mcp", extras);
    return r.ok ? { ok: true, queued: false, to: r.entry.to, subject: r.entry.subject } : r;
  }

  const id = randomUUID();
  await exec("INSERT INTO mail_queue (id, created_at, kind, recipients, subject, body, lead_id, in_reply_to, refs, cc, reply_to, status, send_order) SELECT ?,?,?,?,?,?,?,?,?,?,?, 'pending', COALESCE(MAX(send_order), 0) + 1 FROM mail_queue", [
    id,
    sqlTime(),
    m.kind,
    JSON.stringify(m.to),
    m.subject,
    m.body,
    m.leadId ?? null,
    extras.inReplyTo ?? null,
    extras.references?.length ? JSON.stringify(extras.references) : null,
    m.cc.length ? JSON.stringify(m.cc) : null,
    m.replyTo ?? null,
  ]);
  return { ok: true, queued: true, id };
}

/** You approve (optionally after editing the subject or text). Sends it now. */
export async function approveQueued(id: string, edits: { subject?: string; body?: string } = {}): Promise<{ ok: true; to: string[] } | { ok: false; error: string; blockedForAll?: true }> {
  const q = await getQueued(id);
  if (!q) return { ok: false, error: "That message is no longer in the queue." };
  if (q.archivedAt) return { ok: false, error: "That message is archived. Restore it first." };
  if (q.status !== "pending") return { ok: false, error: `That message was already ${q.status}.` };

  // Claim it first so a double click cannot send it twice.
  const claim = await exec("UPDATE mail_queue SET status = 'sent', decided_at = ? WHERE id = ? AND status = 'pending' AND archived_at IS NULL AND deleted_at IS NULL", [sqlTime(), id]);
  if (!claim.affectedRows) return { ok: false, error: "That message was already handled." };

  const r = await sendEmail(
    { to: q.to, cc: q.cc, replyTo: q.replyTo, subject: edits.subject?.trim() || q.subject, body: edits.body?.trim() || q.body, leadId: q.leadId, kind: q.kind },
    "mcp",
    { inReplyTo: q.inReplyTo, references: q.references },
  );
  if (!r.ok) {
    await exec("UPDATE mail_queue SET status = 'pending', decided_at = NULL, error = ? WHERE id = ?", [r.blockedForAll ? null : r.error.slice(0, 400), id]);
    return r;
  }
  return { ok: true, to: r.entry.to };
}

export async function discardQueued(id: string): Promise<void> {
  await exec("UPDATE mail_queue SET status = 'discarded', decided_at = ? WHERE id = ? AND status = 'pending'", [sqlTime(), id]);
}

// --- sending several ------------------------------------------------------------

/** Stop starting new emails after this long, so the answer gets back before a proxy gives up on the request. */
const SEND_BUDGET_MS = 30_000;

/** Sends one after the other. Stops early on a limit that applies to all (the reason is in `stopped`) or when time is up ("time"). */
async function sendInOrder(todo: QueuedMail[]) {
  const started = Date.now();
  const sent: { to: string[]; subject: string }[] = [];
  const failed: { id: string; to: string[]; subject: string; error: string }[] = [];
  let stopped: string | undefined;
  for (const q of todo) {
    if (Date.now() - started > SEND_BUDGET_MS) {
      stopped = "time";
      break;
    }
    const r = await approveQueued(q.id);
    if (!r.ok && r.blockedForAll) {
      stopped = r.error;
      break;
    }
    if (r.ok) sent.push({ to: r.to, subject: q.subject });
    else failed.push({ id: q.id, to: q.to, subject: q.subject, error: r.error });
  }
  return { sent, failed, left: todo.length - sent.length - failed.length, stopped };
}

/** "Send all" on the Outreach page. Only the emails that were in the popup go out, not ones added since. */
export async function sendAllOutreach(ids: string[]) {
  return sendInOrder((await listWaiting("outreach")).filter((q) => ids.includes(q.id)));
}

// --- sending through Claude, after the owner confirmed -----------------------------

/** Above this many, Claude points to the Outreach page instead of writing every email out in the chat. */
export const REVIEW_IN_CHAT_MAX = 10;
const REVIEW_VALID_MS = 24 * 60 * 60 * 1000;

const outreachUrl = `${SITE.url}/admin/outreach`;

/**
 * Step 1: exactly what would be sent, and a reviewId that covers these emails only. Nothing is sent.
 *
 * What this can and cannot do: the server makes sure Claude looked the emails up first, that only those emails
 * go out, and that every normal rule still applies. It cannot see the chat, so it cannot prove that the owner
 * said yes. That part rests on Claude following the tool's rules and on the client's own permission prompt.
 */
export async function reviewOutreach(ids?: string[]) {
  const waiting = await listWaiting("outreach");
  const chosen = ids ? waiting.filter((q) => ids.includes(q.id)) : waiting;
  const missing = ids?.filter((id) => !waiting.some((q) => q.id === id)) ?? [];
  if (!chosen.length) return { ok: false as const, error: "None of these outreach emails are waiting to be sent." };

  const reviewId = randomUUID();
  await exec("DELETE FROM send_reviews WHERE created_at < ?", [sqlTime(new Date(Date.now() - REVIEW_VALID_MS))]);
  await exec("INSERT INTO send_reviews (id, created_at, email_ids) VALUES (?,?,?)", [reviewId, sqlTime(), JSON.stringify(chosen.map((q) => q.id))]);

  const [smtp, leftToday, blocked] = await Promise.all([getSmtpView(), outreachLeftToday(), blockedAmong(chosen.flatMap((q) => [...q.to, ...q.cc]))]);
  const inChat = chosen.length <= REVIEW_IN_CHAT_MAX;
  return {
    ok: true as const,
    reviewId,
    count: chosen.length,
    canStillSendToday: leftToday,
    doNotContact: blocked.length ? blocked : undefined,
    notWaiting: missing.length ? missing : undefined,
    adminUrl: outreachUrl,
    ...(inChat
      ? {
          from: smtp.from,
          addedToEveryEmail: mailEnding(smtp, true),
          emails: chosen.map((q) => ({
            position: waiting.indexOf(q) + 1,
            id: q.id,
            lead: q.leadName,
            to: q.to,
            cc: q.cc.length ? q.cc : undefined,
            replyTo: q.replyTo,
            subject: q.subject,
            body: q.body,
            lastError: q.error,
          })),
        }
      : {}),
    next: inChat
      ? "NOT sent. Show the owner every email in full (to, subject, body, and what is added at the end), ask whether to send, and stop. Call send_outreach only after they answer yes in a later message."
      : `NOT sent. There are more than ${REVIEW_IN_CHAT_MAX}, so do not write them out: tell the owner how many there are and to read them at ${outreachUrl}, ask whether to send, and stop. Call send_outreach only after they answer yes in a later message.`,
  };
}

/** Step 2: sends the reviewed emails in order. An edit the owner made on the Outreach page since then is what goes out. */
export async function sendReviewed(reviewId: string) {
  const row = (await query<RowDataPacket>("SELECT email_ids FROM send_reviews WHERE id = ? AND created_at >= ?", [reviewId, sqlTime(new Date(Date.now() - REVIEW_VALID_MS))]))[0];
  if (!row) return { ok: false as const, error: "Nothing sent: this reviewId is unknown or older than 24 hours. Call review_outreach, show the owner the emails and ask again." };
  const ids = fromJson<string[]>(row.email_ids, []);
  const todo = (await listWaiting("outreach")).filter((q) => ids.includes(q.id));

  const { sent, failed, left, stopped } = await sendInOrder(todo);
  return {
    ok: true as const,
    sent,
    failed,
    stillWaiting: left,
    alreadyHandled: ids.length - todo.length || undefined,
    stopped: stopped === "time" ? "Taking a break so this answer arrives in time. Call send_outreach again with the same reviewId to send the rest." : stopped,
    adminUrl: outreachUrl,
  };
}
