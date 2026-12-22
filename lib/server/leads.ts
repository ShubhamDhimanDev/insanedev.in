import "server-only";
import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { exec, fromJson, iso, query, sqlTime, transaction } from "./db";
import { outreachCountedSince } from "./mail-limits";
import { moveToTrash } from "./soft-delete";
import { insertLead, type StoredEnquiry } from "./store";

export const LEAD_STATUSES = ["new", "contacted", "qualified", "proposal", "won", "lost", "spam"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export type LeadNote = { id: string; at: string; kind: "note" | "status" | "email"; text: string };
export type Lead = StoredEnquiry & { source: "form" | "manual"; status: LeadStatus; notes: LeadNote[]; followUpAt?: string; updatedAt: string };

const todayUtc = () => new Date().toISOString().slice(0, 10);

function toLead(r: RowDataPacket, notes: LeadNote[]): Lead {
  return {
    id: r.id,
    receivedAt: iso(r.received_at)!,
    source: r.source === "manual" ? "manual" : "form",
    name: r.name,
    email: r.email,
    types: fromJson(r.types, []),
    goal: r.goal,
    budget: r.budget ?? undefined,
    when: r.start_when ?? undefined,
    link: r.link ?? undefined,
    utm: fromJson(r.utm, undefined),
    status: (LEAD_STATUSES as readonly string[]).includes(r.status) ? r.status : "new",
    followUpAt: r.follow_up_at ? String(r.follow_up_at).slice(0, 10) : undefined,
    updatedAt: iso(r.updated_at)!,
    notes,
  };
}

async function notesFor(ids: string[]): Promise<Map<string, LeadNote[]>> {
  const map = new Map<string, LeadNote[]>();
  if (!ids.length) return map;
  const rows = await query<RowDataPacket>("SELECT id, lead_id, at, kind, text FROM lead_notes WHERE lead_id IN (?) ORDER BY at, id", [ids]);
  for (const n of rows) {
    const list = map.get(n.lead_id) ?? [];
    list.push({ id: n.id, at: iso(n.at)!, kind: n.kind, text: n.text });
    map.set(n.lead_id, list);
  }
  return map;
}

async function hydrate(rows: RowDataPacket[]): Promise<Lead[]> {
  const notes = await notesFor(rows.map((r) => r.id));
  return rows.map((r) => toLead(r, notes.get(r.id) ?? []));
}

function whereFor(filter: { status?: LeadStatus; query?: string; dueOnly?: boolean }): { sql: string; args: unknown[] } {
  const where = ["deleted_at IS NULL"];
  const args: unknown[] = [];
  if (filter.status) {
    where.push("status = ?");
    args.push(filter.status);
  }
  if (filter.dueOnly) {
    where.push("follow_up_at IS NOT NULL AND follow_up_at <= ? AND status NOT IN ('won','lost','spam')");
    args.push(todayUtc());
  }
  const q = filter.query?.trim();
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
    where.push("(name LIKE ? OR email LIKE ? OR goal LIKE ? OR budget LIKE ? OR CAST(types AS CHAR) LIKE ?)");
    args.push(like, like, like, like, like);
  }
  return { sql: where.join(" AND "), args };
}

export type LeadFilter = Parameters<typeof whereFor>[0];

/** Newest first. Without a limit, all of them. */
export async function listLeads(filter: LeadFilter & { limit?: number; offset?: number } = {}): Promise<Lead[]> {
  const { sql, args } = whereFor(filter);
  const page = filter.limit === undefined ? "" : " LIMIT ? OFFSET ?";
  return hydrate(await query(`SELECT * FROM leads WHERE ${sql} ORDER BY received_at DESC, id${page}`, page ? [...args, filter.limit, filter.offset ?? 0] : args));
}

export async function countLeads(filter: LeadFilter = {}): Promise<number> {
  const { sql, args } = whereFor(filter);
  return Number((await query<RowDataPacket>(`SELECT COUNT(*) AS n FROM leads WHERE ${sql}`, args))[0]?.n ?? 0);
}

export async function getLead(id: string): Promise<Lead | null> {
  return (await hydrate(await query("SELECT * FROM leads WHERE id = ? AND deleted_at IS NULL", [id])))[0] ?? null;
}

export async function leadCounts(): Promise<Record<LeadStatus | "all" | "due", number>> {
  const out = { all: 0, due: 0 } as Record<LeadStatus | "all" | "due", number>;
  for (const s of LEAD_STATUSES) out[s] = 0;
  for (const r of await query<RowDataPacket>("SELECT status, COUNT(*) AS n FROM leads WHERE deleted_at IS NULL GROUP BY status")) {
    if ((LEAD_STATUSES as readonly string[]).includes(r.status)) out[r.status as LeadStatus] = Number(r.n);
    out.all += Number(r.n);
  }
  const due = await query<RowDataPacket>("SELECT COUNT(*) AS n FROM leads WHERE deleted_at IS NULL AND follow_up_at IS NOT NULL AND follow_up_at <= ? AND status NOT IN ('won','lost','spam')", [todayUtc()]);
  out.due = Number(due[0]?.n ?? 0);
  return out;
}

export type LeadResult = { ok: true; lead: Lead } | { ok: false; error: string };

const noteRow = (kind: LeadNote["kind"], text: string) => ({ id: randomUUID(), at: new Date(), kind, text: text.slice(0, 4000) });

async function respond(id: string): Promise<LeadResult> {
  const lead = await getLead(id);
  return lead ? { ok: true, lead } : { ok: false, error: "Lead not found." };
}

export async function setLeadStatus(id: string, status: LeadStatus): Promise<LeadResult> {
  if (!LEAD_STATUSES.includes(status)) return { ok: false, error: `Status must be one of: ${LEAD_STATUSES.join(", ")}.` };
  const lead = await getLead(id);
  if (!lead) return { ok: false, error: "Lead not found." };
  if (lead.status !== status) {
    const n = noteRow("status", `Status: ${lead.status} → ${status}`);
    await transaction(async (run) => {
      await run("UPDATE leads SET status = ?, updated_at = ? WHERE id = ?", [status, sqlTime(), id]);
      await run("INSERT INTO lead_notes (id, lead_id, at, kind, text) VALUES (?,?,?,?,?)", [n.id, id, sqlTime(n.at), n.kind, n.text]);
    });
  }
  return respond(id);
}

export async function setFollowUp(id: string, date: string | null): Promise<LeadResult> {
  if (date !== null && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: "Use a date like 2026-12-31, or leave empty to clear." };
  const res = await exec("UPDATE leads SET follow_up_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL", [date, sqlTime(), id]);
  if (!res.affectedRows && !(await getLead(id))) return { ok: false, error: "Lead not found." };
  return respond(id);
}

export async function addLeadNote(id: string, text: string, kind: LeadNote["kind"] = "note"): Promise<LeadResult> {
  const t = text.trim();
  if (!t) return { ok: false, error: "Write something first." };
  if (!(await getLead(id))) return { ok: false, error: "Lead not found." };
  const n = noteRow(kind, t);
  await transaction(async (run) => {
    await run("INSERT INTO lead_notes (id, lead_id, at, kind, text) VALUES (?,?,?,?,?)", [n.id, id, sqlTime(n.at), n.kind, n.text]);
    await run("UPDATE leads SET updated_at = ? WHERE id = ?", [sqlTime(), id]);
  });
  return respond(id);
}

/** Logged when an email is sent to the lead; also moves a brand-new lead to "contacted". */
export async function logLeadEmail(id: string, subject: string): Promise<void> {
  const lead = await getLead(id);
  if (!lead) return;
  if (lead.status === "new") await setLeadStatus(id, "contacted");
  await addLeadNote(id, `Emailed: ${subject}`, "email");
}

export const manualLeadSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(100),
  email: z.string().trim().max(200).pipe(z.email("That email doesn’t look right.")),
  goal: z.string().trim().min(3, "Say what they need.").max(4000),
  types: z.array(z.string().trim().min(1).max(60)).max(6).default(["Not sure"]),
  budget: z.string().trim().max(100).optional(),
  when: z.string().trim().max(100).optional(),
  link: z.string().trim().max(300).optional(),
  status: z.enum(LEAD_STATUSES).default("new"),
  source: z.string().trim().max(100).optional(),
});

/** For leads that did not come through the form (a call, a referral, LinkedIn…). */
export async function createLead(raw: unknown): Promise<LeadResult> {
  const parsed = manualLeadSchema.safeParse(raw);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: `${i.path.join(".") || "lead"}: ${i.message}` };
  }
  const { status, source, ...data } = parsed.data;
  const record: StoredEnquiry = {
    id: randomUUID(),
    receivedAt: new Date().toISOString(),
    source: "manual",
    ...data,
    types: (data.types.length ? data.types : ["Not sure"]) as StoredEnquiry["types"],
    budget: data.budget || undefined,
    when: data.when || undefined,
    link: data.link || undefined,
    utm: source ? ({ source } as StoredEnquiry["utm"]) : undefined,
  };
  await insertLead(record);
  if (status !== "new") await setLeadStatus(record.id, status);
  return respond(record.id);
}

/** Moves the lead to the Trash. Its notes stay with it. */
export const deleteLead = (id: string): Promise<boolean> => moveToTrash("leads", id);

/**
 * Removes a lead in the Trash for good, for example when the person asks for their data to be deleted. Its notes
 * go too (ON DELETE CASCADE), and so do the emails written to them. The do-not-contact list is left alone.
 */
export async function purgeLead(id: string): Promise<boolean> {
  const lead = (await query("SELECT email FROM leads WHERE id = ? AND deleted_at IS NOT NULL", [id]))[0];
  if (!lead) return false;
  const theirs = "(lead_id = ? OR (lead_id IS NULL AND JSON_LENGTH(recipients) = 1 AND LOWER(JSON_UNQUOTE(JSON_EXTRACT(recipients, '$[0]'))) = ?))";
  const args = [id, String(lead.email).toLowerCase()];
  const since = outreachCountedSince();
  return transaction(async (run) => {
    await run(`DELETE FROM mail_queue WHERE ${theirs}`, args);
    // Outreach of the last 24 hours still counts towards the daily limit, so those rows are emptied and removed later.
    await run(`UPDATE sent_mail SET recipients = '[]', cc = NULL, subject = '', body = '', error = NULL, lead_id = NULL, deleted_at = ? WHERE ${theirs} AND via = 'outreach' AND status = 'sent' AND at > ?`, [sqlTime(), ...args, since]);
    await run(`DELETE FROM sent_mail WHERE ${theirs} OR (JSON_LENGTH(recipients) = 0 AND at <= ?)`, [...args, since]);
    return (await run("DELETE FROM leads WHERE id = ? AND deleted_at IS NOT NULL", [id])).affectedRows > 0;
  });
}

const csvCell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  // Stop spreadsheets from running a cell that starts like a formula.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function leadsToCsv(): Promise<string> {
  const rows = await listLeads();
  const head = ["id", "received", "status", "name", "email", "needs", "budget", "start", "link", "message", "follow_up", "source", "page"];
  const body = rows.map((l) =>
    [l.id, l.receivedAt, l.status, l.name, l.email, l.types.join("; "), l.budget, l.when, l.link, l.goal, l.followUpAt, l.utm?.source, l.utm?.page].map(csvCell).join(","),
  );
  return [head.join(","), ...body].join("\n");
}
