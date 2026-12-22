import "server-only";
import { randomUUID } from "node:crypto";
import nodemailer from "nodemailer";
import MailComposer from "nodemailer/lib/mail-composer";
import { z } from "zod";
import type { RowDataPacket } from "mysql2/promise";
import { exec, fromJson, iso, query, sqlTime } from "./db";
import { appendToSent } from "./inbox";
import { logLeadEmail } from "./leads";
import { rateLimit } from "./rateLimit";
import { SITE } from "@/lib/site";
import { getSmtpConfig, type SmtpConfig } from "./smtp";
import { blockedAmong } from "./suppression";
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

/** Tells you a reader commented. Plain text, never throws, nothing from the reader goes into a header except the name (one line). */
export async function sendCommentNotice(c: { postTitle: string; postSlug: string; name: string; email: string; body: string; status: "approved" | "pending"; reply: boolean }): Promise<MailResult> {
  try {
    const cfg = await getSmtpConfig();
    if (!cfg || !cfg.notifyTo) return { sent: false, reason: "not-configured" };
    const kind = c.reply ? "reply" : "comment";
    const lines = [
      `${c.name}${c.email ? ` <${c.email}>` : ""} wrote a ${kind} on "${c.postTitle}":`,
      "",
      c.body,
      "",
      "---",
      c.status === "pending" ? "It is waiting for your approval." : "It was published automatically.",
      `Review: ${SITE.url}/admin/comments${c.status === "pending" ? "?status=pending" : ""}`,
      `Post: ${SITE.url}/blog/${c.postSlug}`,
    ];
    await transportOf(cfg).sendMail({
      from: cfg.from,
      to: cfg.notifyTo,
      subject: oneLine(`New ${kind} on ${c.postTitle}`).slice(0, 150),
      text: lines.join("\n"),
    });
    return { sent: true };
  } catch (err) {
    console.error("[comments] mail failed:", errText(err));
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
  /** "outreach" = a first-contact email written by Claude (counted against the daily limit). */
  via: "admin" | "mcp" | "outreach" | "test";
};

/** First-contact emails per rolling 24 hours. Keep it low while a new domain builds a reputation. */
export const outreachDailyLimit = () => Math.max(1, Number(process.env.OUTREACH_DAILY_LIMIT) || 15);

export const sendEmailSchema = z.object({
  to: z.array(z.email("One of the recipient addresses doesn’t look right.")).min(1, "Add a recipient.").max(5, "At most 5 recipients."),
  cc: z.array(z.email()).max(5).default([]),
  subject: z.string().trim().min(1, "Add a subject.").max(200).transform(oneLine),
  body: z.string().trim().min(1, "Write a message.").max(20_000),
  replyTo: z.email().optional(),
  leadId: z.string().max(80).optional(),
  /**
   * "outreach": the first email to someone who has not written to you (adds your opt-out line, counts
   * against the daily limit). "reply": answering someone who wrote to you or filled in the form.
   */
  kind: z.enum(["outreach", "reply"]).optional(),
});

/** What is added under the message: your signature and, for first contact, the opt-out line. */
export const mailEnding = (cfg: Pick<SmtpConfig, "signature" | "outreachFooter">, outreach: boolean) =>
  [cfg.signature ? `-- \n${cfg.signature}` : "", outreach ? cfg.outreachFooter : ""].filter(Boolean).join("\n\n");

/** How many first-contact emails can still go out in the current 24 hours. */
export async function outreachLeftToday(): Promise<number> {
  const rows = await query<RowDataPacket>("SELECT COUNT(*) AS n FROM sent_mail WHERE via = 'outreach' AND status = 'sent' AND at > ?", [sqlTime(new Date(Date.now() - 86_400_000))]);
  return Math.max(0, outreachDailyLimit() - Number(rows[0]?.n ?? 0));
}

export type SendExtras = { inReplyTo?: string; references?: string[] };

const domainOf = (from: string) => (/@([^>\s]+)>?\s*$/.exec(from)?.[1] ?? "insanedev.in").toLowerCase();
const addressOf = (from: string) => /<([^>]+)>/.exec(from)?.[1] ?? from.trim();

export async function sendEmail(
  raw: unknown,
  via: SentMail["via"],
  extras: SendExtras = {},
): Promise<{ ok: true; entry: SentMail } | { ok: false; error: string; /** Nothing is wrong with this email: a limit or missing setup stops every send. */ blockedForAll?: true }> {
  const parsed = sendEmailSchema.safeParse(raw);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: `${i.path.join(".") || "email"}: ${i.message}` };
  }
  const cfg = await getSmtpConfig();
  if (!cfg) return { ok: false, error: "SMTP is not set up yet. Add it in the admin panel under Settings → SMTP.", blockedForAll: true };
  if (!rateLimit("send-mail", 30, 60 * 60 * 1000).ok) return { ok: false, error: "Sending limit reached (30 per hour). Try again later.", blockedForAll: true };

  const m = parsed.data;

  // Never contact someone who asked us to stop (or bounced). Test mails go to yourself.
  if (via !== "test") {
    const blocked = await blockedAmong([...m.to, ...m.cc]);
    if (blocked.length) return { ok: false, error: `Not sent: ${blocked.join(", ")} ${blocked.length > 1 ? "are" : "is"} on the do-not-contact list (Email page, Do not contact).` };
  }
  const outreach = m.kind === "outreach";
  if (outreach) {
    if (!cfg.outreachFooter.trim()) return { ok: false, error: "Add an opt-out line for first-contact emails on the SMTP page before sending outreach.", blockedForAll: true };
    if ((await outreachLeftToday()) === 0) return { ok: false, error: `Daily outreach limit reached (${outreachDailyLimit()} first-contact emails per 24 hours). Try again tomorrow.`, blockedForAll: true };
  }
  if (outreach && via === "mcp") via = "outreach";

  const text = [m.body, mailEnding(cfg, outreach)].filter(Boolean).join("\n\n");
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
  const mailOptions = {
    from: cfg.from,
    to: m.to,
    cc: m.cc,
    replyTo: m.replyTo,
    subject: m.subject,
    text,
    messageId: `<${randomUUID()}@${domainOf(cfg.from)}>`,
    inReplyTo: extras.inReplyTo ? oneLine(extras.inReplyTo) : undefined,
    references: extras.references?.map(oneLine).filter(Boolean),
    headers: outreach ? { "List-Unsubscribe": `<mailto:${addressOf(cfg.from)}?subject=unsubscribe>` } : undefined,
  };
  try {
    await transportOf(cfg).sendMail(mailOptions);
  } catch (err) {
    entry.status = "failed";
    entry.error = errText(err);
  }
  if (entry.status === "sent") {
    // Keep a copy in the mailbox's Sent folder so webmail shows the conversation. Best effort.
    try {
      const rawMessage = await new Promise<Buffer>((resolve, reject) => new MailComposer(mailOptions).compile().build((e, b) => (e ? reject(e) : resolve(b))));
      await appendToSent(rawMessage);
    } catch (err) {
      console.error("[mail] could not save a copy to Sent:", errText(err));
    }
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

const toSent = (r: RowDataPacket): SentMail => ({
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
});

export async function listSentMail(limit = 50, offset = 0): Promise<SentMail[]> {
  const rows = await query<RowDataPacket>("SELECT * FROM sent_mail ORDER BY at DESC LIMIT ? OFFSET ?", [Math.max(1, Math.min(limit, 200)), Math.max(0, Math.trunc(offset))]);
  return rows.map(toSent);
}

export async function countSentMail(): Promise<number> {
  return Number((await query<RowDataPacket>("SELECT COUNT(*) AS n FROM sent_mail"))[0]?.n ?? 0);
}

/**
 * Removes entries from this list only. The messages themselves were already delivered and stay in the recipients' inboxes.
 * Outreach sent in the last 24 hours is kept: those rows are what the daily outreach limit counts, so deleting them
 * would let the limit be bypassed. They can be deleted tomorrow.
 */
export async function deleteSentMail(ids: string[]): Promise<{ deleted: number; kept: number }> {
  const clean = [...new Set(ids.filter((i) => /^[0-9a-f-]{36}$/i.test(i)))].slice(0, 200);
  if (!clean.length) return { deleted: 0, kept: 0 };
  const marks = clean.map(() => "?").join(",");
  const counted = "via = 'outreach' AND status = 'sent' AND at > ?";
  const since = sqlTime(new Date(Date.now() - 86_400_000));
  const res = await exec(`DELETE FROM sent_mail WHERE id IN (${marks}) AND NOT (${counted})`, [...clean, since]);
  return { deleted: res.affectedRows, kept: clean.length - res.affectedRows };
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
