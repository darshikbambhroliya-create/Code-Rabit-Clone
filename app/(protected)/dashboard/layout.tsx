import React, { Suspense } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { isAdminEmail } from "@/features/admin/utils";
import { getServerSession } from "@/features/auth/actions";
import { AppSidebar } from "@/features/dashboard/component/app-siderbar";

async function AdminAwareSidebar() {
  const session = await getServerSession();
  const isAdmin = isAdminEmail(session?.user?.email);

  return <AppSidebar isAdmin={isAdmin} />;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <Suspense fallback={<AppSidebar isAdmin={false} />}>
        <AdminAwareSidebar />
      </Suspense>

      <main className="relative isolate flex min-h-svh min-w-0 flex-1 flex-col overflow-x-clip bg-background">
        {/* Subtle Japanese portfolio backdrop: shoji grid + warm vermilion/gold wash */}
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] overflow-hidden">
          <div className="absolute -top-32 right-0 h-[360px] w-[520px] rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--primary)_11%,transparent)_0%,color-mix(in_oklch,var(--brand-gold)_7%,transparent)_45%,transparent_72%)]" />
          <div className="bg-shoji-grid absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,#000_0%,transparent_100%)]" />
        </div>
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pb-10 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </SidebarProvider>
  );
}
