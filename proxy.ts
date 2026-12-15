import { NextRequest } from "next/server";
import React from "react";
import { handleAuthProxy } from "./utils/auth-proxy";

export async function proxy(Req: NextRequest) {
  return handleAuthProxy(Req);
}
export const config = {
  matcher: ["/", "/sign-in", "/sign-up", "/dashboard/:path*"],
};
