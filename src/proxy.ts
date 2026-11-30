import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/modules/auth/domain/session";
import { getAuthSecret, verifySessionToken } from "@/modules/auth/infrastructure/session-token";

const PUBLIC_PATHS = ["/login"];

/**
 * Optimistic check only: redirects visitors without a valid token.
 * Real authorization happens in the DAL (requireUser / requireAdmin) close to the data.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token, getAuthSecret()) : null;
  const isPublic = PUBLIC_PATHS.includes(pathname);

  if (!session && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (session && isPublic) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Skip static assets, PWA files and Next internals: they must load before signing in
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|manifest.webmanifest|sw.js|offline.html|icons/).*)",
  ],
};
