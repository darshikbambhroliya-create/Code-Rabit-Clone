"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { authClient } from "@/utils/auth-client";

function getDisplayName(name?: string | null, email?: string | null) {
  const trimmed = name?.trim();
  if (trimmed) return trimmed;
  if (email) return email.split("@")[0];
  return "Account";
}

function getInitials(label: string) {
  const parts = label.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return label.slice(0, 2).toUpperCase();
}

export function LandingAuthNav() {
  const { data: session, isPending } = authClient.useSession();

  // Signed-in state: show user's avatar + name and direct Dashboard button
  if (!isPending && session?.user) {
    const displayName = getDisplayName(session.user.name, session.user.email);

    return (
      <div className="flex items-center gap-2">
        <Link
          href="/dashboard"
          className="hidden items-center gap-2 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground shadow-xs transition-colors hover:border-primary/45 sm:inline-flex"
        >
          <Avatar className="size-5 border border-border/70">
            {session.user.image ? (
              <AvatarImage src={session.user.image} alt={displayName} />
            ) : null}
            <AvatarFallback className="text-[9px] font-semibold">
              {getInitials(displayName)}
            </AvatarFallback>
          </Avatar>
          <span className="max-w-[140px] truncate">{displayName}</span>
        </Link>

        <Button
          size="sm"
          nativeButton={false}
          render={<Link href="/dashboard" />}
          className="gap-1.5"
        >
          Dashboard
          <ArrowRight className="size-3.5" />
        </Button>
      </div>
    );
  }

  // Signed-out / loading state
  return (
    <div className="flex items-center gap-2">
      <Button
        size="sm"
        variant="ghost"
        nativeButton={false}
        render={<Link href="/dashboard" />}
        className="hidden sm:inline-flex"
      >
        Dashboard
      </Button>
      <Button
        size="sm"
        nativeButton={false}
        render={<Link href="/sign-in" />}
      >
        Sign in
      </Button>
    </div>
  );
}
