import { NextRequest, NextResponse } from "next/server";
import { auth } from "./auth";
import { SIGN_IN_PATH } from "@/features/auth/utils";

export async function handleAuthProxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const session = await auth.api.getSession({
    headers: request.headers,
  });

  // Homepage
  if (pathname === "/") {
    if (session) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return NextResponse.next();
  }

  // Sign-in page
  if (pathname === SIGN_IN_PATH) {
    if (session) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return NextResponse.next();
  }

  // Protected routes
  if (!session) {
    const signInUrl = new URL(SIGN_IN_PATH, request.url);

    signInUrl.searchParams.set(
      "callbackUrl",
      `${pathname}${request.nextUrl.search}`
    );

    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}
