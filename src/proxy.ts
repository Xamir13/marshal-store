import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE = "marshall_session";

/**
 * Edge proxy (formerly middleware): lightweight redirect guard based on
 * session-cookie presence. Real authorization (role checks) happens
 * server-side in layouts and API routes.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasSession = req.cookies.has(SESSION_COOKIE);

  if (pathname.startsWith("/admin")) {
    if (!pathname.startsWith("/admin/login") && !hasSession) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/account") && !hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/account/:path*", "/admin/:path*"],
};
