import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { EnquiryInput } from "@/lib/schema";

export type StoredEnquiry = Omit<EnquiryInput, "website"> & { id: string; receivedAt: string };

/**
 * Appends one JSON line per enquiry to `${ENQUIRY_STORE_DIR || ".data"}/enquiries.jsonl`.
 * Saving happens BEFORE any email so a mail failure never loses a lead.
 * Swap this module for a database later without touching the route.
 */
export async function saveEnquiry(input: EnquiryInput): Promise<StoredEnquiry> {
  const { website: _honeypot, ...data } = input;
  void _honeypot;
  const record: StoredEnquiry = { id: randomUUID(), receivedAt: new Date().toISOString(), ...data };
  // The path is chosen at runtime (env var), so tell Turbopack not to trace the whole project for it.
  const dir = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.ENQUIRY_STORE_DIR || ".data");
  await mkdir(dir, { recursive: true });
  await appendFile(path.join(dir, "enquiries.jsonl"), JSON.stringify(record) + "\n", { encoding: "utf8", mode: 0o600 });
  return record;
}
