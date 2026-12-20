import "server-only";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { dbConfigured, exec, sqlTime } from "./db";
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

// The salt lives only in memory and rotates every UTC day, so ids cannot be linked across days.
let salt = { day: "", value: "" };
function dailySalt(now: Date) {
  const day = now.toISOString().slice(0, 10);
  if (salt.day !== day) salt = { day, value: randomBytes(16).toString("hex") };
  return salt.value;
}

export function visitorId(ip: string, ua: string, now = new Date()) {
  return createHash("sha256").update(`${dailySalt(now)}|${ip}|${ua}`).digest("hex").slice(0, 16);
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
