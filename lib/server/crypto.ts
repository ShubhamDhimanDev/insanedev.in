import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/** Master secret for sessions and for the stored SMTP password. */
export function appSecret(): string | null {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || null;
}

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export function hmac(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

/** Constant-time string comparison (hashes first so lengths never leak). */
export function safeEqual(a: string, b: string) {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}

const key = (secret: string) => scryptSync(secret, "insanedev-admin-v1", 32);

/** AES-256-GCM. Output: iv.tag.data (base64url). */
export function encrypt(plain: string): string {
  const secret = appSecret();
  if (!secret) throw new Error("Set ADMIN_PASSWORD (or ADMIN_SESSION_SECRET) before saving secrets.");
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(secret), iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

/** Returns null if the value is damaged or the secret has changed since it was saved. */
export function decrypt(token: string): string | null {
  const secret = appSecret();
  if (!secret) return null;
  try {
    const [iv, tag, data] = token.split(".").map((p) => Buffer.from(p, "base64url"));
    const d = createDecipheriv("aes-256-gcm", key(secret), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(data), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}
