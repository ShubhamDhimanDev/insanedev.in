import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { sha256 } from "./crypto";
import { exec, iso, query, sqlTime } from "./db";

/**
 * Tokens for the MCP endpoint. Only a SHA-256 of each token is stored; the
 * token itself is shown once, when it is created.
 */
export type TokenInfo = { id: string; name: string; createdAt: string; lastUsedAt?: string };

export async function listTokens(): Promise<TokenInfo[]> {
  const rows = await query<RowDataPacket>("SELECT id, name, created_at, last_used_at FROM mcp_tokens ORDER BY created_at");
  return rows.map((r) => ({ id: r.id, name: r.name, createdAt: iso(r.created_at)!, lastUsedAt: iso(r.last_used_at) ?? undefined }));
}

export async function createToken(name: string): Promise<{ token: string; info: TokenInfo }> {
  const token = `idv_${randomBytes(32).toString("base64url")}`;
  const info: TokenInfo = { id: randomUUID(), name: name.trim().slice(0, 60) || "Claude", createdAt: new Date().toISOString() };
  await exec("INSERT INTO mcp_tokens (id, name, hash, created_at) VALUES (?, ?, ?, ?)", [info.id, info.name, sha256(token), sqlTime(info.createdAt)]);
  // Keep the list short: drop the oldest beyond 20.
  await exec("DELETE FROM mcp_tokens WHERE id NOT IN (SELECT id FROM (SELECT id FROM mcp_tokens ORDER BY created_at DESC LIMIT 20) t)");
  return { token, info };
}

export async function revokeToken(id: string) {
  await exec("DELETE FROM mcp_tokens WHERE id = ?", [id]);
}

/** True if the bearer token is valid. Records when it was last used (at most once a minute). */
export async function checkToken(token: string): Promise<boolean> {
  if (!token.startsWith("idv_") || token.length > 200) return false;
  const rows = await query<RowDataPacket>("SELECT id FROM mcp_tokens WHERE hash = ?", [sha256(token)]);
  if (!rows[0]) return false;
  const now = new Date();
  await exec("UPDATE mcp_tokens SET last_used_at = ? WHERE id = ? AND (last_used_at IS NULL OR last_used_at < ?)", [
    sqlTime(now),
    rows[0].id,
    sqlTime(new Date(now.getTime() - 60_000)),
  ]);
  return true;
}
