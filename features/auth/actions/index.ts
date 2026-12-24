"use server";
import { cache } from "react";
import { auth } from "@/utils/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_AUTH_CALLBACK, getSafePath, SIGN_IN_PATH } from "../utils";

export async function signWithGithub(formData: FormData) {

  const callback = formData.get("callbackUrl");

  const url = getSafePath(typeof callback === "string" ? callback : null);
  
  const result = await auth.api.signInSocial({
    body: {
      provider: "github",
      callbackURL: url,
    },
    headers: await headers(),
  });
  if (result.url) {
    redirect(result.url);
  }
}

// Deduplicate session lookups within a single server render (e.g. layout + page)
const readSessionOnce = cache(async () => {
  return auth.api.getSession({
    headers: await headers(),
  });
});

export async function getServerSession() {
  return readSessionOnce();
}
export async function requireAuth() {
  const session = await getServerSession();
  if (!session) {
    redirect(SIGN_IN_PATH);
  }
  return session;
}

export async function requireUnAuth() {
  const session = await getServerSession();
  if (session) {
    redirect(DEFAULT_AUTH_CALLBACK);
  }
}
