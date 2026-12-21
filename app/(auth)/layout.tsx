import Image from "next/image";
import Link from "next/link";
import React, { Suspense } from "react";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { requireUnAuth } from "@/features/auth/actions";

async function AuthContent({ children }: { children: React.ReactNode }) {
  await requireUnAuth();

  return <>{children}</>;
}

function AuthSkeleton() {
  return (
    <div className="h-[340px] w-full max-w-md animate-pulse rounded-2xl border border-border/70 bg-card/70 shadow-sm" />
  );
}

const AuthLayout = async ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="relative flex min-h-svh flex-col overflow-hidden bg-background">
      {/* Subtle radial glow & grid matching the landing page */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--primary)_18%,transparent),transparent_68%)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,color-mix(in_oklch,var(--border)_40%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklch,var(--border)_40%,transparent)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,#000_45%,transparent_100%)]" />

      <header className="flex h-16 items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="overflow-hidden rounded-lg border border-border/70 bg-background shadow-xs">
            <Image
              src="/logo.png"
              alt="ChaiCodeReview"
              width={28}
              height={28}
              className="shrink-0"
            />
          </div>
          <span className="text-sm font-semibold tracking-tight">
            ChaiCodeReview
          </span>
          <span className="rounded-md border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
            AI
          </span>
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
