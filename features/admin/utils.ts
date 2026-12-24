import { notFound } from "next/navigation";
import { env } from "@/env";
import { requireAuth } from "@/features/auth/actions";

/**
 * Returns true only if the given email is listed in ADMIN_EMAILS.
 * Always fails closed (returns false) when ADMIN_EMAILS is missing or empty.
 */
export function isAdminEmail(email?: string | null): boolean {
  if (!email) {
    return false;
  }

  const raw = env.ADMIN_EMAILS;
  if (!raw) {
    return false;
  }

  const allowedEmails = raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  if (allowedEmails.length === 0) {
    return false;
  }

  return allowedEmails.includes(email.trim().toLowerCase());
}

/**
 * Server guard for /dashboard/admin and any future admin-only actions.
 * Returns a 404 (notFound) so non-admins cannot even discover the page.
 */
export async function requireAdmin() {
  const session = await requireAuth();

  if (!isAdminEmail(session.user.email)) {
    notFound();
  }

  return session;
}
