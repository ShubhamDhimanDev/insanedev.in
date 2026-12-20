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
};

/** What the admin form may see: everything except the password. */
export type SmtpView = Omit<SmtpConfig, "pass"> & {
  hasPassword: boolean;
  /** "panel" = saved here, "env" = only from environment variables, "none" = not set up. */
  source: "panel" | "env" | "none";
  /** True when a saved password can no longer be read (the secret changed). */
  passwordUnreadable: boolean;
};

async function readStored(): Promise<Stored> {
  const rows = await query("SELECT value FROM settings WHERE name = 'smtp'");
  return rows[0] ? fromJson<Stored>(rows[0].value, {}) : {};
}

function resolve(stored: Stored) {
  const host = stored.host || process.env.SMTP_HOST || "";
  const port = stored.port || Number(process.env.SMTP_PORT || 587);
  const secure =
    stored.secure ?? (process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465);
  const user = stored.user ?? process.env.SMTP_USER ?? "";
  const decrypted = stored.passEnc ? decrypt(stored.passEnc) : null;
  const pass = decrypted ?? (stored.passEnc ? "" : (process.env.SMTP_PASS ?? ""));
  const notifyTo = stored.notifyTo || process.env.MAIL_TO || "";
  const from = stored.from || process.env.MAIL_FROM || user || notifyTo;
  const cfg: SmtpConfig = { host, port, secure, user, pass, from, notifyTo, signature: stored.signature ?? "" };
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
