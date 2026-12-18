import nodemailer from "nodemailer";
import type { StoredEnquiry } from "./store";

type MailResult = { sent: true } | { sent: false; reason: "not-configured" | "failed" };

/** Header values must never contain line breaks (header injection). */
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

function config() {
  const host = process.env.SMTP_HOST;
  const to = process.env.MAIL_TO;
  if (!host || !to) return null;
  const port = Number(process.env.SMTP_PORT || 587);
  return {
    transport: {
      host,
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" } : undefined,
    },
    to,
    from: process.env.MAIL_FROM || process.env.SMTP_USER || to,
  };
}

/** Plain-text notification to you. Reply-To is the enquirer. Never throws. */
export async function sendEnquiryMail(e: StoredEnquiry): Promise<MailResult> {
  const cfg = config();
  if (!cfg) return { sent: false, reason: "not-configured" };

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
    await nodemailer
      .createTransport(cfg.transport)
      .sendMail({
        from: cfg.from,
        to: cfg.to,
        replyTo: e.email,
        subject: oneLine(`New enquiry from ${e.name}: ${e.types[0]}`).slice(0, 150),
        text: lines.join("\n"),
      });
    return { sent: true };
  } catch (err) {
    console.error("[enquiry] mail failed:", err instanceof Error ? err.message : "unknown error");
    return { sent: false, reason: "failed" };
  }
}
