import { requireUnAuth } from "@/features/auth/actions";
import React, { Suspense } from "react";

async function AuthContent({ children }: { children: React.ReactNode }) {
  await requireUnAuth();

  return <>{children}</>;
}

const AuthLayout = async ({ children }: { children: React.ReactNode }) => {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Suspense fallback={<p>Loading...</p>}>
        <AuthContent>{children}</AuthContent>
      </Suspense>
    </main>
  );
};

export default AuthLayout;
