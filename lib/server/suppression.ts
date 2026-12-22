import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { exec, iso, query, sqlTime } from "./db";
import { moveToTrash } from "./soft-delete";

/**
 * Do-not-contact list. Nothing is ever sent to an address on it (see sendEmail in mail.ts), whoever
 * asks, and Claude can add to it but never remove from it. Add people who say "stop", bounce hard,
 * or complain.
 */

export type Suppressed = { email: string; reason: string; createdAt: string };

const norm = (e: string) => e.trim().toLowerCase();

export async function listSuppressed(): Promise<Suppressed[]> {
  const rows = await query<RowDataPacket>("SELECT email, reason, created_at FROM suppressed WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 1000");
  return rows.map((r) => ({ email: r.email, reason: r.reason, createdAt: iso(r.created_at)! }));
}

/** Which of these addresses are on the list. */
export async function blockedAmong(emails: string[]): Promise<string[]> {
  const list = [...new Set(emails.map(norm))].filter(Boolean);
  if (!list.length) return [];
  const rows = await query<RowDataPacket>("SELECT email FROM suppressed WHERE email IN (?) AND deleted_at IS NULL", [list]);
  return rows.map((r) => r.email as string);
}

export async function addSuppressed(email: string, reason = ""): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const e = norm(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || e.length > 200) return { ok: false, error: "That email address doesn’t look right." };
  await exec("INSERT INTO suppressed (email, reason, created_at) VALUES (?,?,?) ON DUPLICATE KEY UPDATE reason = VALUES(reason), deleted_at = NULL", [e, reason.replace(/[\r\n]+/g, " ").trim().slice(0, 200), sqlTime()]);
  return { ok: true, email: e };
}

export async function removeSuppressed(email: string): Promise<void> {
  await moveToTrash("suppressed", norm(email));
}
