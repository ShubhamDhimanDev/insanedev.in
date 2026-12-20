import "server-only";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { dbConfigured, exec, sqlTime } from "./db";

export type StoredEvent = {
  ts: string;
  event: string;
  path: string;
  /** Anonymous visitor id: hash of IP + browser + today's random salt. Changes daily; the IP is never stored. */
  vid: string;
  device: "mobile" | "desktop" | "bot";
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

export function deviceOf(ua: string): StoredEvent["device"] {
  if (/bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(ua)) return "bot";
  return /mobile|android|iphone|ipad/i.test(ua) ? "mobile" : "desktop";
}

/** Events older than this are deleted (a few at a time, as new ones arrive), so the table cannot grow forever. */
const KEEP_DAYS = 400;

/**
 * Stores one event in the database (so a redeploy never loses it and the admin Analytics page can read it).
 * Without a database it falls back to a local file, which nothing reads.
 */
export async function saveEvent(ev: StoredEvent) {
  if (dbConfigured()) {
    await exec("INSERT INTO events (ts, event, path, vid, device, props) VALUES (?,?,?,?,?,?)", [
      sqlTime(ev.ts),
      ev.event,
      ev.path,
      ev.vid,
      ev.device,
      ev.props ? JSON.stringify(ev.props) : null,
    ]);
    if (Math.random() < 0.01) await exec("DELETE FROM events WHERE ts < ?", [sqlTime(new Date(Date.now() - KEEP_DAYS * 86_400_000))]);
    return;
  }
  const dir = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.ENQUIRY_STORE_DIR || ".data");
  await mkdir(dir, { recursive: true });
  await appendFile(path.join(dir, "events.jsonl"), JSON.stringify(ev) + "\n", { encoding: "utf8", mode: 0o600 });
}
