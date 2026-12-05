import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const host = req.headers.get("host") || "";
  const pathname = req.nextUrl.pathname;

  // Awards subdomain: only allow /awards/* paths
  if (host === "awards.globalrsd.co.uk") {
    if (pathname === "/awards" || pathname.startsWith("/awards/")) {
      return NextResponse.next();
    }
    const awardsUrl = new URL("/awards", req.url);
    return NextResponse.redirect(awardsUrl);
  }

  // Conferences subdomain: only allow /events/conferences/* paths
  if (host === "conferences.globalrsd.co.uk") {
    if (pathname === "/events/conferences" || pathname.startsWith("/events/conferences/")) {
      return NextResponse.next();
    }
    const conferencesUrl = new URL("/events/conferences", req.url);
    return NextResponse.redirect(conferencesUrl);
  }

  // Main domain: no restrictions
  return NextResponse.next();
}

export const config = {
  matcher: ["/:path*"],
};
