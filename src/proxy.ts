import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);
  if (!sessionCookie) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/pulse/:path*",
    "/quick/:path*",
    "/vaults/:path*",
    "/tech/:path*",
    "/jobs/:path*",
    "/watchlist/:path*",
    "/journey/:path*",
    "/studio/:path*",
    "/graph/:path*",
    "/ai/:path*",
    "/settings/:path*",
  ],
};
