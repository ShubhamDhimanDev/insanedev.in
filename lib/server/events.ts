import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";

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

/** Appends one JSON line per event to `${ENQUIRY_STORE_DIR || ".data"}/events.jsonl`. */
export async function saveEvent(ev: StoredEvent) {
  const dir = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.ENQUIRY_STORE_DIR || ".data");
  await mkdir(dir, { recursive: true });
  await appendFile(path.join(dir, "events.jsonl"), JSON.stringify(ev) + "\n", { encoding: "utf8", mode: 0o600 });
}
