import { getSessionCookie } from "better-auth/cookies";
import { NextRequest, NextResponse } from "next/server";
import { SIGN_IN_PATH } from "@/features/auth/utils";

export async function handleAuthProxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSessionCookie = Boolean(getSessionCookie(request));

  // Homepage & auth pages (avoid redirect loops on expired cookies)
  if (pathname === "/" || pathname === SIGN_IN_PATH || pathname === "/sign-up") {
    return NextResponse.next();
  }

  // Protected routes: fast cookie check here; real session is verified by requireAuth()
  if (!hasSessionCookie) {
    const signInUrl = new URL(SIGN_IN_PATH, request.url);

    signInUrl.searchParams.set(
      "callbackUrl",
      `${pathname}${request.nextUrl.search}`
    );

    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}
