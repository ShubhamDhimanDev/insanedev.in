import "server-only";
import { randomUUID } from "node:crypto";
import type { EnquiryInput } from "@/lib/schema";
import { exec, sqlTime } from "./db";

export type StoredEnquiry = Omit<EnquiryInput, "website"> & {
  id: string;
  receivedAt: string;
  /** Missing on older records = "form". */
  source?: "form" | "manual";
};

/**
 * Saves a contact-form enquiry as a row in `leads` (status "new").
 * Saving happens BEFORE any email so a mail failure never loses a lead.
 */
export async function saveEnquiry(input: EnquiryInput): Promise<StoredEnquiry> {
  const { website: _honeypot, ...data } = input;
  void _honeypot;
  const record: StoredEnquiry = { id: randomUUID(), receivedAt: new Date().toISOString(), source: "form", ...data };
  await insertLead(record);
  return record;
}

export async function insertLead(r: StoredEnquiry, status = "new") {
  await exec(
    `INSERT INTO leads (id, received_at, source, name, email, types, goal, budget, start_when, link, utm, status, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      r.id,
      sqlTime(r.receivedAt),
      r.source ?? "form",
      r.name,
      r.email,
      JSON.stringify(r.types),
      r.goal,
      r.budget ?? null,
      r.when ?? null,
      r.link ?? null,
      r.utm ? JSON.stringify(r.utm) : null,
      status,
      sqlTime(r.receivedAt),
    ],
  );
}
