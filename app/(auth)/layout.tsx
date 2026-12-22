import { requireUnAuth } from "@/features/auth/actions";
import React, { Suspense } from "react";

async function AuthContent({ children }: { children: React.ReactNode }) {
  await requireUnAuth();

  return <>{children}</>;
}

const AuthLayout = async ({ children }: { children: React.ReactNode }) => {
  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--primary)_16%,transparent)_0%,color-mix(in_oklch,var(--brand-gold)_10%,transparent)_45%,transparent_72%)]" />
        <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/15" />
        <div className="bg-shoji-grid absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_65%_65%_at_50%_50%,#000_35%,transparent_100%)]" />
        <div className="bg-seigaiha absolute inset-x-0 bottom-0 h-48 opacity-75 [mask-image:linear-gradient(to_top,#000_0%,transparent_100%)]" />
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading...</p>}>
        <AuthContent>{children}</AuthContent>
      </Suspense>
    </main>
  );
};

export default AuthLayout;
