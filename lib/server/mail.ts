import "server-only";
import { randomUUID } from "node:crypto";
import nodemailer from "nodemailer";
import { z } from "zod";
import type { RowDataPacket } from "mysql2/promise";
import { exec, fromJson, iso, query, sqlTime } from "./db";
import { logLeadEmail } from "./leads";
import { rateLimit } from "./rateLimit";
import { getSmtpConfig, type SmtpConfig } from "./smtp";
import type { StoredEnquiry } from "./store";

export type MailResult = { sent: true; id?: string } | { sent: false; reason: "not-configured" | "failed"; error?: string };

/** Header values must never contain line breaks (header injection). */
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

const transportOf = (c: SmtpConfig) =>
  nodemailer.createTransport({
    host: c.host,
    port: c.port,
    secure: c.secure,
    auth: c.user ? { user: c.user, pass: c.pass } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });

const errText = (e: unknown) => (e instanceof Error ? e.message : "unknown error").slice(0, 300);

/** Plain-text notification to you. Reply-To is the enquirer. Never throws. */
export async function sendEnquiryMail(e: StoredEnquiry): Promise<MailResult> {
  const cfg = await getSmtpConfig();
  if (!cfg || !cfg.notifyTo) return { sent: false, reason: "not-configured" };

  const lines = [
    `Name: ${e.name}`,
    `Email: ${e.email}`,
    `Needs: ${e.types.join(", ")}`,
    e.budget ? `Budget: ${e.budget}` : null,
    e.when ? `Start: ${e.when}` : null,
    e.link ? `Link: ${e.link}` : null,
    "",
    e.goal,
    "",
    "---",
    `Received: ${e.receivedAt}`,
    `Id: ${e.id}`,
    e.utm ? `Attribution: ${JSON.stringify(e.utm)}` : null,
  ].filter((l): l is string => l !== null);

  try {
    await transportOf(cfg).sendMail({
      from: cfg.from,
      to: cfg.notifyTo,
      replyTo: e.email,
      subject: oneLine(`New enquiry from ${e.name}: ${e.types[0]}`).slice(0, 150),
      text: lines.join("\n"),
    });
    return { sent: true };
  } catch (err) {
    console.error("[enquiry] mail failed:", errText(err));
    return { sent: false, reason: "failed" };
  }
}

// ---------------------------------------------------------------------------
// Emails you send yourself (admin panel or Claude)
// ---------------------------------------------------------------------------

export type SentMail = {
  id: string;
  at: string;
  to: string[];
  cc?: string[];
  subject: string;
  body: string;
  status: "sent" | "failed";
  error?: string;
  leadId?: string;
  via: "admin" | "mcp" | "test";
};

export const sendEmailSchema = z.object({
  to: z.array(z.email("One of the recipient addresses doesn’t look right.")).min(1, "Add a recipient.").max(5, "At most 5 recipients."),
  cc: z.array(z.email()).max(5).default([]),
  subject: z.string().trim().min(1, "Add a subject.").max(200).transform(oneLine),
  body: z.string().trim().min(1, "Write a message.").max(20_000),
  replyTo: z.email().optional(),
  leadId: z.string().max(80).optional(),
});

export async function sendEmail(
  raw: unknown,
  via: SentMail["via"],
): Promise<{ ok: true; entry: SentMail } | { ok: false; error: string }> {
  const parsed = sendEmailSchema.safeParse(raw);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: `${i.path.join(".") || "email"}: ${i.message}` };
  }
  const cfg = await getSmtpConfig();
  if (!cfg) return { ok: false, error: "SMTP is not set up yet. Add it in the admin panel under Settings → SMTP." };
  if (!rateLimit("send-mail", 30, 60 * 60 * 1000).ok) return { ok: false, error: "Sending limit reached (30 per hour). Try again later." };

  const m = parsed.data;
  const text = cfg.signature ? `${m.body}\n\n-- \n${cfg.signature}` : m.body;
  const entry: SentMail = {
    id: randomUUID(),
    at: new Date().toISOString(),
    to: m.to,
    cc: m.cc.length ? m.cc : undefined,
    subject: m.subject,
    body: m.body,
    status: "sent",
    leadId: m.leadId,
    via,
  };
  try {
    await transportOf(cfg).sendMail({ from: cfg.from, to: m.to, cc: m.cc, replyTo: m.replyTo, subject: m.subject, text });
  } catch (err) {
    entry.status = "failed";
    entry.error = errText(err);
  }
  // The mail has already gone (or failed): a logging problem must not hide that.
  await exec(
    "INSERT INTO sent_mail (id, at, recipients, cc, subject, body, status, error, lead_id, via) VALUES (?,?,?,?,?,?,?,?,?,?)",
    [entry.id, sqlTime(entry.at), JSON.stringify(entry.to), entry.cc ? JSON.stringify(entry.cc) : null, entry.subject, entry.body, entry.status, entry.error ?? null, entry.leadId ?? null, entry.via],
  ).catch((err) => console.error("[mail] could not log sent mail:", errText(err)));
  if (entry.status === "failed") return { ok: false, error: `The mail server refused it: ${entry.error}` };
  if (m.leadId) await logLeadEmail(m.leadId, m.subject);
  return { ok: true, entry };
}

export async function listSentMail(limit = 50): Promise<SentMail[]> {
  const rows = await query<RowDataPacket>("SELECT * FROM sent_mail ORDER BY at DESC LIMIT ?", [Math.max(1, Math.min(limit, 200))]);
  return rows.map((r) => ({
    id: r.id,
    at: iso(r.at)!,
    to: fromJson<string[]>(r.recipients, []),
    cc: fromJson<string[] | undefined>(r.cc, undefined) ?? undefined,
    subject: r.subject,
    body: r.body,
    status: r.status === "failed" ? "failed" : "sent",
    error: r.error ?? undefined,
    leadId: r.lead_id ?? undefined,
    via: r.via,
  }));
}

/** Connects and logs in without sending anything. */
export async function verifySmtp(): Promise<{ ok: true } | { ok: false; error: string }> {
  const cfg = await getSmtpConfig();
  if (!cfg) return { ok: false, error: "No SMTP host is set." };
  try {
    await transportOf(cfg).verify();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: errText(err) };
  }
}

/** Sends a short message to the notification address so you can see it arrive. */
export async function sendTestEmail(to?: string) {
  const cfg = await getSmtpConfig();
  const target = to || cfg?.notifyTo;
  if (!target) return { ok: false as const, error: "Enter an address to send the test to." };
  return sendEmail(
    { to: [target], subject: "Test email from your insanedev.in admin", body: "If you can read this, your SMTP settings work." },
    "test",
  );
}
