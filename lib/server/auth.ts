import "server-only";
import { io } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { dbConfigured } from "./db";
import { appSecret, hmac, safeEqual } from "./crypto";
import { rateLimit } from "./rateLimit";

export const SESSION_COOKIE = "admin_session";
const SESSION_DAYS = 7;

export const adminConfigured = () => Boolean(process.env.ADMIN_PASSWORD);

/** Signed, expiring cookie: base64url(JSON {exp}) + "." + HMAC. Nothing secret inside. */
function makeToken(now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ exp: now + SESSION_DAYS * 86_400_000 })).toString("base64url");
  return `${body}.${hmac(body, appSecret()!)}`;
}

function tokenValid(token: string | undefined, now = Date.now()) {
  const secret = appSecret();
  if (!token || !secret) return false;
  const [body, sig] = token.split(".");
  if (!body || !sig || !safeEqual(sig, hmac(body, secret))) return false;
  try {
    const { exp } = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as { exp?: number };
    return typeof exp === "number" && exp > now;
  } catch {
    return false;
  }
}

export async function isAdmin() {
  // Time-dependent check: keep it (and everything after it) out of the static shell.
  await io();
  return tokenValid((await cookies()).get(SESSION_COOKIE)?.value);
}

/** Session only (no database needed). For the login and setup pages. */
export async function requireSession() {
  if (!(await isAdmin())) redirect("/admin/login");
}

/**
 * Call at the top of every admin page and every Server Action. Redirects to the
 * login page, or to the setup page while the database is not configured.
 */
export async function requireAdmin() {
  await requireSession();
  if (!dbConfigured()) redirect("/admin/setup");
}

export type LoginResult = { ok: true } | { ok: false; error: string };

export async function login(password: string): Promise<LoginResult> {
  if (!adminConfigured()) return { ok: false, error: "Admin is not set up. Add ADMIN_PASSWORD to .env.local and restart." };
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const limited = rateLimit(`admin-login:${ip}`, 8, 15 * 60 * 1000);
  if (!limited.ok) return { ok: false, error: `Too many attempts. Try again in ${Math.ceil(limited.retryAfterSec / 60)} min.` };
  if (!safeEqual(password, process.env.ADMIN_PASSWORD!)) return { ok: false, error: "Wrong password." };

  (await cookies()).set(SESSION_COOKIE, makeToken(), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: SESSION_DAYS * 86_400,
  });
  return { ok: true };
}

export async function logout() {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/admin" });
}
