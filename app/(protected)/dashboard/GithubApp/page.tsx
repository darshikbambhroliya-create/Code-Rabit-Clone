import { Suspense } from "react";
import { DashboardHeader } from "@/features/dashboard/component/dashboardHeader";
import { getInstallationStatus } from "@/features/github/action/installation";
import { GithubConnectCard } from "@/features/github/components/GithubCard";
import { getGithubInstallationUrl } from "@/features/github/utils/github-app";
import { requireAuth } from "@/features/auth/actions";

async function GithubAppContent() {
  const session = await requireAuth();

  const installation = await getInstallationStatus(session.user.id);
  const installUrl = getGithubInstallationUrl(session.user.id);

  return (
    <GithubConnectCard installUrl={installUrl} installation={installation} />
  );
}

export default function GithubApp() {
  return (
    <>
      <DashboardHeader title="GithubApp" description="Show repos" />

      <Suspense fallback={<GithubAppSkeleton />}>
        <GithubAppContent />
      </Suspense>
    </>
  );
}

function GithubAppSkeleton() {
  return (
    <div className="animate-pulse space-y-4 rounded-xl border p-6">
      <div className="h-6 w-40 rounded bg-muted" />
      <div className="h-4 w-64 rounded bg-muted" />
      <div className="h-10 w-32 rounded bg-muted" />
    </div>
  );
}
