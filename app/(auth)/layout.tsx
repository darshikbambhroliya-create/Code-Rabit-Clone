import Image from "next/image";
import Link from "next/link";
import React, { Suspense } from "react";
import { HankoStamp } from "@/components/japanese-art";
import { BackgroundBeams } from "@/components/ui/background-beams";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { requireUnAuth } from "@/features/auth/actions";

async function AuthContent({ children }: { children: React.ReactNode }) {
  await requireUnAuth();

  return <>{children}</>;
}

function AuthSkeleton() {
  return (
    <div className="h-[340px] w-full max-w-md animate-pulse rounded-xl border border-border bg-card/70 shadow-sm" />
  );
}

const AuthLayout = async ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-hidden bg-background">
      {/* Subtle Japanese portfolio backdrop matching landing & dashboard */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <BackgroundBeams className="opacity-35" />
        <div className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--primary)_16%,transparent)_0%,color-mix(in_oklch,var(--brand-gold)_10%,transparent)_45%,transparent_72%)]" />
        <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/15" />
        <div className="bg-shoji-grid absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_65%_65%_at_50%_50%,#000_35%,transparent_100%)]" />
        <div className="bg-seigaiha absolute inset-x-0 bottom-0 h-48 opacity-75 [mask-image:linear-gradient(to_top,#000_0%,transparent_100%)]" />
      </div>

      <header className="flex h-16 items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="overflow-hidden rounded-md border border-border bg-card shadow-xs">
            <Image
              src="/mergestamp-logo.png"
              alt="MergeStamp"
              width={28}
              height={28}
              className="shrink-0"
            />
          </div>
          <span className="text-sm font-semibold tracking-tight">
            MergeStamp
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            AI
          </span>
          <HankoStamp char="印" className="size-5 text-[10px]" />
        </Link>

        <ModeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Suspense fallback={<AuthSkeleton />}>
          <AuthContent>{children}</AuthContent>
        </Suspense>
      </main>
    </div>
  );
};

export default AuthLayout;
