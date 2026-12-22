import "server-only";
import { randomUUID } from "node:crypto";
import { appSecret, hmac, safeEqual } from "./crypto";

/**
 * Short-lived signed links that let Claude upload one image file over plain HTTP, because MCP tool
 * calls are a poor way to carry a file. The "upload:" prefix keeps these signatures apart from the
 * admin session cookie, which is signed with the same secret: neither can stand in for the other.
 */

const MINUTES = 15;
export const UPLOAD_LINK_MINUTES = MINUTES;

/** What the file is for. No prompt: just the library. With `reference`: a reference picture for that prompt, not its finished image. */
export type UploadTarget = { promptId?: string; reference?: { note: string } };
type Claims = UploadTarget & { exp: number; jti: string };
const sign = (body: string, secret: string) => hmac(`upload:${body}`, secret);

// Used links, kept until they expire. In memory is enough: one Node process, and a link lives 15 minutes.
const used = new Map<string, number>();

/** Null when no admin secret is configured. */
export function makeUploadToken(target: UploadTarget): string | null {
  const secret = appSecret();
  if (!secret) return null;
  const claims: Claims = { exp: Date.now() + MINUTES * 60_000, jti: randomUUID(), ...target };
  const body = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

/** The claims of a valid, unexpired, unused token. */
export function readUploadToken(token: string): Claims | null {
  const secret = appSecret();
  const [body, sig] = token.split(".");
  if (!secret || !body || !sig || !safeEqual(sig, sign(body, secret))) return null;
  try {
    const c = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Claims;
    return c.exp > Date.now() && !used.has(c.jti) ? c : null;
  } catch {
    return null;
  }
}

/** Marks a link as used. False when another request got there first. */
export function claimUpload(c: Claims): boolean {
  const now = Date.now();
  for (const [k, exp] of used) if (exp <= now) used.delete(k);
  if (used.has(c.jti)) return false;
  used.set(c.jti, c.exp);
  return true;
}

/** Give the link back after a failed upload, so the same link can be tried again. */
export const releaseUpload = (c: Claims) => void used.delete(c.jti);
