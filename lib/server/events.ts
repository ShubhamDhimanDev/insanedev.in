import "server-only";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { dbConfigured, exec, query, sqlTime } from "./db";
import { deviceFromUa, type Device } from "./ua";

export type StoredEvent = {
  ts: string;
  event: string;
  path: string;
  /** Anonymous visitor id: hash of IP + browser + today's random salt. Changes daily; the IP is never stored. */
  vid: string;
  device: Device;
  /** Browser and operating system family ("Chrome", "Windows"): no versions, not the raw string. */
  browser?: string | null;
  os?: string | null;
  /** Two-letter country code from the visitor's IP (the IP itself is never stored). */
  country?: string | null;
  props?: Record<string, string | number | boolean>;
};

/**
 * Today's random salt. It is kept in the database so a restart or deploy does not turn a returning visitor
 * into a new one, and the salts of earlier days are deleted, so ids cannot be linked across days or traced back.
 */
let salt: { day: string; value: Promise<string> } | undefined;

function dailySalt(now: Date): Promise<string> {
  const day = now.toISOString().slice(0, 10);
  if (salt?.day !== day) {
    const value = loadSalt(day).catch((err) => {
      if (salt?.value === value) salt = undefined; // try again on the next event
      throw err;
    });
    salt = { day, value };
  }
  return salt.value;
}

async function loadSalt(day: string): Promise<string> {
  const fresh = randomBytes(16).toString("hex");
  if (!dbConfigured()) return fresh;
  await exec("DELETE FROM event_salts WHERE day < ?", [day]);
  await exec("INSERT IGNORE INTO event_salts (day, salt) VALUES (?, ?)", [day, fresh]);
  // Another process may have saved one first; everybody uses the saved one.
  return String((await query("SELECT salt FROM event_salts WHERE day = ?", [day]))[0].salt);
}

export async function visitorId(ip: string, ua: string, now = new Date()) {
  return createHash("sha256").update(`${await dailySalt(now)}|${ip}|${ua}`).digest("hex").slice(0, 16);
}

export const deviceOf = deviceFromUa;

// Events are kept for good: they are anonymous (no IP, no cookie, an id that changes every day),
// so they are statistics, not personal records. A few hundred bytes per event.

/**
 * Stores one event in the database (so a redeploy never loses it and the admin Analytics page can read it).
 * Without a database it falls back to a local file, which nothing reads.
 */
export async function saveEvent(ev: StoredEvent) {
  if (dbConfigured()) {
    await exec("INSERT INTO events (ts, event, path, vid, device, browser, os, country, props) VALUES (?,?,?,?,?,?,?,?,?)", [
      sqlTime(ev.ts),
      ev.event,
      ev.path,
      ev.vid,
      ev.device,
      ev.browser ?? null,
      ev.os ?? null,
      ev.country ?? null,
      ev.props ? JSON.stringify(ev.props) : null,
    ]);
    return;
  }
  const dir = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.ENQUIRY_STORE_DIR || ".data");
  await mkdir(dir, { recursive: true });
  await appendFile(path.join(dir, "events.jsonl"), JSON.stringify(ev) + "\n", { encoding: "utf8", mode: 0o600 });
}
