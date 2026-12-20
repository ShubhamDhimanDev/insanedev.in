import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { bust } from "./cache";
import { dbConfigured, exec, fromJson, query, sqlTime } from "./db";
import { DEFAULT_PRIVACY, DEFAULT_TERMS } from "@/lib/legal-defaults";
import { SETTINGS_SCHEMAS, withDefaults, type SettingsSection, type SiteSettings } from "@/lib/settings-types";

/** Uncached read, for the admin panel and the MCP endpoint. The public site uses lib/content.ts. */
export async function readSettings(): Promise<SiteSettings> {
  // No database (for example a build on a machine without one): the defaults, so the site still builds.
  if (!dbConfigured()) return withDefaults({});
  const rows = await query<RowDataPacket>("SELECT name, value FROM settings WHERE name IN ('seo','aeo','booking','comments','popup','legal')");
  return withDefaults(Object.fromEntries(rows.map((r) => [r.name, fromJson(r.value, {})])));
}

export type SaveResult<T> = { ok: true; value: T } | { ok: false; error: string; fields?: Record<string, string> };

/**
 * Merge `patch` into one section, validate the whole section, save.
 * Partial patches are fine (the MCP tools send only what changed).
 */
export async function saveSettings<S extends SettingsSection>(
  section: S,
  patch: Partial<SiteSettings[S]>,
): Promise<SaveResult<SiteSettings[S]>> {
  const current = (await readSettings())[section];
  const parsed = SETTINGS_SCHEMAS[section].safeParse({ ...current, ...patch });
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0] ?? section)] ??= i.message;
    const first = parsed.error.issues[0];
    return { ok: false, error: `${first.path.join(".") || section}: ${first.message}`, fields };
  }
  await exec(
    "INSERT INTO settings (name, value, updated_at) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = VALUES(updated_at)",
    [section, JSON.stringify(parsed.data), sqlTime()],
  );
  bust("settings");
  return { ok: true, value: parsed.data as SiteSettings[S] };
}

/** "20 December 2026", in UTC so the server's time zone does not matter. */
const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/**
 * Save the Privacy Policy or the Terms of Use. Empty text, or text identical to the suggested text, is stored as "" so the
 * page keeps following the suggested text. Saving real changes sets the page's "last updated" date to today.
 */
export async function saveLegalPage(which: "privacy" | "terms", body: string): Promise<SaveResult<SiteSettings["legal"]>> {
  const text = body.replace(/\r\n/g, "\n").trim();
  const suggested = (which === "privacy" ? DEFAULT_PRIVACY : DEFAULT_TERMS).trim();
  const stored = text === suggested ? "" : text;
  const current = (await readSettings()).legal[which];
  if (stored === current) return { ok: true, value: (await readSettings()).legal }; // nothing changed: keep the date
  return saveSettings("legal", which === "privacy" ? { privacy: stored, privacyUpdated: today() } : { terms: stored, termsUpdated: today() });
}
