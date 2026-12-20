import "server-only";
import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { exec, fromJson, iso, query, sqlTime } from "./db";
import { sendEmail, sendEmailSchema, type SendExtras } from "./mail";
import { getMailPolicy } from "./smtp";
import { blockedAmong } from "./suppression";

/**
 * Emails written by Claude wait here until you approve them (admin, Email page), unless you turned
 * automatic sending on for that kind (SMTP page). This is the safety net between an AI and your
 * reputation: nothing leaves your address that you have not either read or pre-approved.
 */

export type QueuedMail = {
  id: string;
  createdAt: string;
  kind: "outreach" | "reply";
  to: string[];
  subject: string;
  body: string;
  leadId?: string;
  inReplyTo?: string;
  references: string[];
  status: "pending" | "sent" | "discarded" | "failed";
  error?: string;
};

function toQueued(r: RowDataPacket): QueuedMail {
  return {
    id: r.id,
    createdAt: iso(r.created_at)!,
    kind: r.kind === "reply" ? "reply" : "outreach",
    to: fromJson<string[]>(r.recipients, []),
    subject: r.subject,
    body: r.body,
    leadId: r.lead_id ?? undefined,
    inReplyTo: r.in_reply_to ?? undefined,
    references: fromJson<string[]>(r.refs, []),
    status: r.status,
    error: r.error ?? undefined,
  };
}

export async function listQueue(status: QueuedMail["status"] = "pending", limit = 50): Promise<QueuedMail[]> {
  const rows = await query<RowDataPacket>("SELECT * FROM mail_queue WHERE status = ? ORDER BY created_at DESC LIMIT ?", [status, Math.max(1, Math.min(limit, 200))]);
  return rows.map(toQueued);
}

export const pendingCount = async () => Number((await query<RowDataPacket>("SELECT COUNT(*) AS n FROM mail_queue WHERE status = 'pending'"))[0]?.n ?? 0);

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
  await exec("INSERT INTO mail_queue (id, created_at, kind, recipients, subject, body, lead_id, in_reply_to, refs, status) VALUES (?,?,?,?,?,?,?,?,?, 'pending')", [
    id,
    sqlTime(),
    m.kind,
    JSON.stringify(m.to),
    m.subject,
    m.body,
    m.leadId ?? null,
    extras.inReplyTo ?? null,
    extras.references?.length ? JSON.stringify(extras.references) : null,
  ]);
  return { ok: true, queued: true, id };
}

/** You approve (optionally after editing the subject or text). Sends it now. */
export async function approveQueued(id: string, edits: { subject?: string; body?: string } = {}): Promise<{ ok: true; to: string[] } | { ok: false; error: string }> {
  const row = (await query<RowDataPacket>("SELECT * FROM mail_queue WHERE id = ?", [id]))[0];
  if (!row) return { ok: false, error: "That message is no longer in the queue." };
  const q = toQueued(row);
  if (q.status !== "pending") return { ok: false, error: `That message was already ${q.status}.` };

  // Claim it first so a double click cannot send it twice.
  const claim = await exec("UPDATE mail_queue SET status = 'sent', decided_at = ? WHERE id = ? AND status = 'pending'", [sqlTime(), id]);
  if (!claim.affectedRows) return { ok: false, error: "That message was already handled." };

  const r = await sendEmail(
    { to: q.to, subject: edits.subject?.trim() || q.subject, body: edits.body?.trim() || q.body, leadId: q.leadId, kind: q.kind },
    "mcp",
    { inReplyTo: q.inReplyTo, references: q.references },
  );
  if (!r.ok) {
    await exec("UPDATE mail_queue SET status = 'pending', decided_at = NULL, error = ? WHERE id = ?", [r.error.slice(0, 400), id]);
    return r;
  }
  return { ok: true, to: r.entry.to };
}

export async function discardQueued(id: string): Promise<void> {
  await exec("UPDATE mail_queue SET status = 'discarded', decided_at = ? WHERE id = ? AND status = 'pending'", [sqlTime(), id]);
}
