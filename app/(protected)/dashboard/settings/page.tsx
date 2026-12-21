import { Suspense } from "react";
import { getUserAiConfig } from "@/features/ai/resolve-model";
import { requireAuth } from "@/features/auth/actions";
import { DashboardHeader } from "@/features/dashboard/component/dashboardHeader";
import { SettingsView } from "@/features/dashboard/component/settings-view";
import { getDashboardStats } from "@/features/dashboard/server/stats";
import {
  getInstallationStatus,
  getUserInstallationId,
} from "@/features/github/action/installation";
import { getGithubInstallationUrl } from "@/features/github/utils/github-app";

async function SettingsContent() {
  const session = await requireAuth();
  const userId = session.user.id;

  const [installation, installationId, aiConfig] = await Promise.all([
    getInstallationStatus(userId),
    getUserInstallationId(userId),
    getUserAiConfig(userId).catch((error) => {
      console.warn(
        "Could not load user_ai_config (run prisma db push if table is missing):",
        error
      );
      return null;
    }),
  ]);

  const stats = await getDashboardStats(installationId);

  return (
    <div className="pt-6">
      <SettingsView
        user={{
          id: session.user.id,
          name: session.user.name ?? null,
          email: session.user.email,
          emailVerified: Boolean(session.user.emailVerified),
          image: session.user.image ?? null,
        }}
        installation={installation}
        installUrl={getGithubInstallationUrl(userId)}
        aiConfig={aiConfig}
        usage={{
          syncedRepos: stats.syncedRepos,
          totalPrs: stats.totalPrs,
          reviewedPrs: stats.reviewedPrs,
        }}
      />
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 pt-6">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="h-36 animate-pulse rounded-xl border border-border/60 bg-muted/40"
        />
      ))}
    </div>
  );
}

export default function SettingsPage() {
  return (
    <>
      <DashboardHeader
        title="Settings"
        description="Manage your profile, appearance, AI key, and GitHub connection."
      />

      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsContent />
      </Suspense>
    </>
  );
}
