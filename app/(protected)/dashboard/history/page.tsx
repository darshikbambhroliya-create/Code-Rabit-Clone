import { Suspense } from "react";
import { requireAuth } from "@/features/auth/actions";
import { DashboardHeader } from "@/features/dashboard/component/dashboardHeader";
import { getUserInstallationId } from "@/features/github/action/installation";
import { HistoryView } from "@/features/history/components/HistoryView";
import { getUserHistory } from "@/features/history/server/log";

async function HistoryContent() {
  const session = await requireAuth();
  const installationId = await getUserInstallationId(session.user.id);
  const entries = await getUserHistory(session.user.id, installationId);

  return <HistoryView entries={entries} />;
}

function HistorySkeleton() {
  return (
    <div className="space-y-4 pt-6">
      <div className="h-16 animate-pulse rounded-xl border border-border/60 bg-muted/40" />
      <div className="h-72 animate-pulse rounded-xl border border-border/60 bg-muted/40" />
    </div>
  );
}

export default function HistoryPage() {
  return (
    <>
      <DashboardHeader
        title="History"
        description="AI-reviewed PRs and removed repositories."
      />

      <Suspense fallback={<HistorySkeleton />}>
        <HistoryContent />
      </Suspense>
    </>
  );
}
