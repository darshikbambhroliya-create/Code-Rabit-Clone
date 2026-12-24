import { Suspense } from "react";
import { AdminDashboardView } from "@/features/admin/components/AdminDashboardView";
import { getAdminMetrics } from "@/features/admin/server/metrics";
import { requireAdmin } from "@/features/admin/utils";
import { DashboardHeader } from "@/features/dashboard/component/dashboardHeader";

async function AdminContent() {
  // Always verifies session + ADMIN_EMAILS allowlist on the server (404 otherwise)
  await requireAdmin();
  const metrics = await getAdminMetrics();

  return <AdminDashboardView metrics={metrics} />;
}

function AdminSkeleton() {
  return (
    <div className="space-y-5 pt-6">
      <div className="h-32 animate-pulse rounded-xl border border-border/60 bg-muted/40" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-xl border border-border/60 bg-muted/40"
          />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="h-56 animate-pulse rounded-xl border border-border/60 bg-muted/40 lg:col-span-7" />
        <div className="h-56 animate-pulse rounded-xl border border-border/60 bg-muted/40 lg:col-span-5" />
      </div>
      <div className="h-64 animate-pulse rounded-xl border border-border/60 bg-muted/40" />
    </div>
  );
}

export default function AdminPage() {
  return (
    <>
      <DashboardHeader
        title="Admin Overview"
        description="System overview"
      />

      <Suspense fallback={<AdminSkeleton />}>
        <AdminContent />
      </Suspense>
    </>
  );
}
