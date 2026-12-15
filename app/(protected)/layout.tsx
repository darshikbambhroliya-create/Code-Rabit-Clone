import { requireAuth } from "@/features/auth/actions";
import React, { Suspense } from "react";

async function ProtectedContent({ children }: { children: React.ReactNode }) {
  await requireAuth();

  return <>{children}</>;
}

const ProtectedLayout = async ({ children }: { children: React.ReactNode }) => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ProtectedContent>{children}</ProtectedContent>
    </Suspense>
  );
};

export default ProtectedLayout;
