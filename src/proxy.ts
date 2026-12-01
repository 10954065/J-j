import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic gate: visitors without a session cookie never reach admin pages.
 * This is not the security boundary — every admin page and action re-validates the
 * session and permissions on the server.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  if (!request.cookies.has("jj_admin")) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
