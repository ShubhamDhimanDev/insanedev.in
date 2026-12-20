import "server-only";
import { z } from "zod";
import { decrypt, encrypt } from "./crypto";
import { exec, fromJson, query, sqlTime } from "./db";

/**
 * SMTP settings saved from the admin panel. Kept in their own row (name "smtp"),
 * apart from the public sections, and never exposed to the MCP endpoint. The password is
 * encrypted at rest. Anything left empty here falls back to the SMTP_* env vars.
 */


type Stored = {
  host?: string;
  port?: number;
  secure?: boolean;
  user?: string;
  passEnc?: string;
  from?: string;
  notifyTo?: string;
  signature?: string;
  /** Incoming mail (IMAP). Host defaults to the SMTP host; the login is the same as for SMTP. */
  imapHost?: string;
  imapPort?: number;
  /** Added to the end of first-contact (outreach) emails: how to opt out. */
  outreachFooter?: string;
  /** When true, Claude's replies / outreach go out without waiting for your approval. */
  autoReplies?: boolean;
  autoOutreach?: boolean;
};

export type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  notifyTo: string;
  signature: string;
  imapHost: string;
  imapPort: number;
  outreachFooter: string;
  autoReplies: boolean;
  autoOutreach: boolean;
};

/** What the admin form may see: everything except the password. */
export type SmtpView = Omit<SmtpConfig, "pass"> & {
  hasPassword: boolean;
  /** "panel" = saved here, "env" = only from environment variables, "none" = not set up. */
  source: "panel" | "env" | "none";
  /** True when a saved password can no longer be read (the secret changed). */
  passwordUnreadable: boolean;
};

export const DEFAULT_OUTREACH_FOOTER = "If you would rather not hear from me again, reply with “no thanks” and I will not email you again.";

/** Connection details for reading the mailbox. Same login as SMTP. Null if no host or no login is known. */
export async function getImapConfig(): Promise<{ host: string; port: number; secure: boolean; user: string; pass: string } | null> {
  const { cfg } = resolve(await readStored());
  if (!cfg.imapHost || !cfg.user || !cfg.pass) return null;
  // Port 993 is TLS from the first byte; any other port starts plain and upgrades with STARTTLS when the server offers it.
  return { host: cfg.imapHost, port: cfg.imapPort, secure: cfg.imapPort === 993, user: cfg.user, pass: cfg.pass };
}

/** Whether Claude's emails wait for your approval. Both default to "wait". */
export async function getMailPolicy(): Promise<{ autoReplies: boolean; autoOutreach: boolean }> {
  const { cfg } = resolve(await readStored());
  return { autoReplies: cfg.autoReplies, autoOutreach: cfg.autoOutreach };
}

async function readStored(): Promise<Stored> {
  const rows = await query("SELECT value FROM settings WHERE name = 'smtp'");
  return rows[0] ? fromJson<Stored>(rows[0].value, {}) : {};
}

function resolve(stored: Stored) {
  const host = stored.host || process.env.SMTP_HOST || "";
  const port = stored.port || Number(process.env.SMTP_PORT || 587);
  // Port 465 speaks TLS from the first byte; every other port (587, 25) starts plain and upgrades with STARTTLS.
  // Deriving it from the port avoids the "wrong version number" error that a mismatched checkbox causes.
  const secure = port === 465;
  const user = stored.user ?? process.env.SMTP_USER ?? "";
  const decrypted = stored.passEnc ? decrypt(stored.passEnc) : null;
  const pass = decrypted ?? (stored.passEnc ? "" : (process.env.SMTP_PASS ?? ""));
  const notifyTo = stored.notifyTo || process.env.MAIL_TO || "";
  const from = stored.from || process.env.MAIL_FROM || user || notifyTo;
  const cfg: SmtpConfig = {
    host,
    port,
    secure,
    user,
    pass,
    from,
    notifyTo,
    signature: stored.signature ?? "",
    imapHost: stored.imapHost || process.env.IMAP_HOST || host,
    imapPort: stored.imapPort || Number(process.env.IMAP_PORT || 993),
    outreachFooter: stored.outreachFooter ?? DEFAULT_OUTREACH_FOOTER,
    autoReplies: stored.autoReplies ?? false,
    autoOutreach: stored.autoOutreach ?? false,
  };
  return { cfg, passwordUnreadable: Boolean(stored.passEnc) && decrypted === null };
}

/** Full config including the password. Server-side only, used to send. Null if no host is set. */
export async function getSmtpConfig(): Promise<SmtpConfig | null> {
  const { cfg } = resolve(await readStored());
  return cfg.host ? cfg : null;
}

export async function getSmtpView(): Promise<SmtpView> {
  const stored = await readStored();
  const { cfg, passwordUnreadable } = resolve(stored);
  const { pass, ...rest } = cfg;
  const saved = Boolean(stored.host);
  return {
    ...rest,
    hasPassword: Boolean(pass),
    passwordUnreadable,
    source: saved ? "panel" : cfg.host ? "env" : "none",
  };
}

export const smtpInputSchema = z.object({
  host: z.string().trim().min(1, "Enter the SMTP host.").max(200),
  port: z.coerce.number().int().min(1).max(65535),
  secure: z.boolean(),
  user: z.string().trim().max(200),
  /** Empty = keep the saved password. */
  pass: z.string().max(500),
  clearPass: z.boolean().default(false),
  from: z.string().trim().min(3, "Enter the From address.").max(200),
  notifyTo: z.string().trim().max(200).pipe(z.union([z.literal(""), z.email("That email doesn’t look right.")])),
  signature: z.string().trim().max(1000),
  imapHost: z.string().trim().max(200).default(""),
  /** 0 = the default (993). */
  imapPort: z.coerce.number().int().min(0).max(65535).default(0),
  outreachFooter: z.string().trim().max(500).default(DEFAULT_OUTREACH_FOOTER),
  autoReplies: z.boolean().default(false),
  autoOutreach: z.boolean().default(false),
});

export async function saveSmtp(raw: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = smtpInputSchema.safeParse(raw);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: `${i.path.join(".") || "smtp"}: ${i.message}` };
  }
  const { pass, clearPass, ...rest } = parsed.data;
  let passEnc: string | undefined;
  try {
    if (pass) passEnc = encrypt(pass);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not encrypt the password." };
  }
  const cur = await readStored();
  const next: Stored = { ...rest, passEnc: clearPass ? undefined : (passEnc ?? cur.passEnc) };
  await exec(
    "INSERT INTO settings (name, value, updated_at) VALUES ('smtp', ?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = VALUES(updated_at)",
    [JSON.stringify(next), sqlTime()],
  );
  return { ok: true };
}
