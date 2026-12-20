import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { exec, sqlTime } from "./db";
import { insertLead, type StoredEnquiry } from "./store";

/**
 * One-time import of the old file storage (`.data/*.json[l]`, before the
 * database) into MySQL. Safe to run again: rows that already exist are
 * skipped. The files are left in place.
 */

const dir = () => path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.ENQUIRY_STORE_DIR || ".data");

async function read(name: string): Promise<string | null> {
  try {
    return await readFile(path.join(dir(), name), "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}
const lines = (t: string | null) =>
  (t ?? "")
    .split("\n")
    .filter((l) => l.trim())
    .flatMap((l) => {
      try {
        return [JSON.parse(l)];
      } catch {
        return [];
      }
    });
const json = (t: string | null) => {
  try {
    return t ? JSON.parse(t) : null;
  } catch {
    return null;
  }
};
const isDup = (e: unknown) => (e as { code?: string })?.code === "ER_DUP_ENTRY";

export type ImportReport = Record<string, { imported: number; skipped: number }>;

export async function importLegacyFiles(): Promise<ImportReport> {
  const report: ImportReport = {};
  const count = (k: string) => (report[k] ??= { imported: 0, skipped: 0 });
  const once = async (k: string, fn: () => Promise<void>) => {
    try {
      await fn();
      count(k).imported++;
    } catch (e) {
      if (isDup(e)) count(k).skipped++;
      else throw e;
    }
  };

  // leads + their saved state
  const states: Record<string, { status?: string; notes?: { id: string; at: string; kind: string; text: string }[]; followUpAt?: string; updatedAt?: string }> =
    json(await read("lead-state.json")) ?? {};
  for (const r of lines(await read("enquiries.jsonl")) as StoredEnquiry[]) {
    if (!r?.id) continue;
    const st = states[r.id];
    await once("leads", async () => {
      await insertLead(r, st?.status ?? "new");
      if (st?.followUpAt || st?.updatedAt) await exec("UPDATE leads SET follow_up_at = ?, updated_at = ? WHERE id = ?", [st.followUpAt ?? null, sqlTime(st.updatedAt ?? r.receivedAt), r.id]);
      for (const n of st?.notes ?? []) {
        await exec("INSERT IGNORE INTO lead_notes (id, lead_id, at, kind, text) VALUES (?,?,?,?,?)", [n.id, r.id, sqlTime(n.at), n.kind, n.text]);
      }
    });
  }

  // posts
  for (const p of (json(await read("posts.json")) ?? []) as Record<string, any>[]) { // eslint-disable-line @typescript-eslint/no-explicit-any
    await once("posts", async () => {
      const meta = { takeaways: p.takeaways ?? [], faq: p.faq ?? [], tags: p.tags ?? [], coverImage: p.coverImage ?? "", coverAlt: p.coverAlt ?? "", seoTitle: p.seoTitle ?? "", seoDescription: p.seoDescription ?? "", canonical: p.canonical ?? "", ogImage: p.ogImage ?? "", noindex: !!p.noindex };
      await exec("INSERT INTO posts (id, slug, status, title, excerpt, content, meta, published_at, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)", [
        p.id, p.slug, p.status, p.title, p.excerpt ?? "", p.content ?? "", JSON.stringify(meta), p.publishedAt ? sqlTime(p.publishedAt) : null, sqlTime(p.createdAt), sqlTime(p.updatedAt),
      ]);
    });
  }

  // settings sections, and SMTP (already encrypted; stays readable while the secret is unchanged)
  const settings = json(await read("settings.json")) ?? {};
  for (const [name, value] of Object.entries(settings)) {
    await once("settings", async () => {
      await exec("INSERT INTO settings (name, value, updated_at) VALUES (?,?,?)", [name, JSON.stringify(value), sqlTime()]);
    });
  }
  const smtp = json(await read("smtp.json"));
  if (smtp) {
    await once("settings", async () => {
      await exec("INSERT INTO settings (name, value, updated_at) VALUES ('smtp',?,?)", [JSON.stringify(smtp), sqlTime()]);
    });
  }

  // sent mail
  for (const m of lines(await read("sent-mail.jsonl"))) {
    if (!m?.id) continue;
    await once("sent mail", async () => {
      await exec("INSERT INTO sent_mail (id, at, recipients, cc, subject, body, status, error, lead_id, via) VALUES (?,?,?,?,?,?,?,?,?,?)", [
        m.id, sqlTime(m.at), JSON.stringify(m.to ?? []), m.cc ? JSON.stringify(m.cc) : null, m.subject, m.body ?? "", m.status, m.error ?? null, m.leadId ?? null, m.via ?? "admin",
      ]);
    });
  }

  // MCP tokens
  for (const t of (json(await read("mcp-tokens.json")) ?? []) as { id: string; name: string; hash: string; createdAt: string; lastUsedAt?: string }[]) {
    await once("tokens", async () => {
      await exec("INSERT INTO mcp_tokens (id, name, hash, created_at, last_used_at) VALUES (?,?,?,?,?)", [t.id, t.name, t.hash, sqlTime(t.createdAt), t.lastUsedAt ? sqlTime(t.lastUsedAt) : null]);
    });
  }
  return report;
}

export async function legacyFilesPresent(): Promise<boolean> {
  for (const f of ["enquiries.jsonl", "posts.json", "settings.json", "smtp.json", "lead-state.json", "sent-mail.jsonl", "mcp-tokens.json"]) {
    if ((await read(f)) !== null) return true;
  }
  return false;
}
