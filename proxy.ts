import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic gate for /admin: no session cookie means no page. This only sends
 * people to the login page sooner. The real check (signature and expiry)
 * happens in every admin page and Server Action (lib/server/auth.ts).
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  if (!req.cookies.has("admin_session")) return NextResponse.redirect(new URL("/admin/login", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
