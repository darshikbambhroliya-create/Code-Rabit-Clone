import { Suspense } from "react";
import {
  isAiProviderId,
  isThinkingPower,
  type PublicUserAiConfig,
} from "@/features/ai/providers";
import { requireAuth } from "@/features/auth/actions";
import { DashboardHeader } from "@/features/dashboard/component/dashboardHeader";
import { SettingsView } from "@/features/dashboard/component/settings-view";
import type { GithubInstallationStatus } from "@/features/dashboard/lib/type";
import { getSettingsUsage } from "@/features/dashboard/server/stats";
import { getGithubInstallationUrl } from "@/features/github/utils/github-app";
import { prisma } from "@/utils/db";

async function SettingsContent() {
  const session = await requireAuth();
  const userId = session.user.id;

  // Fetch GitHub installation + BYOK config in ONE database roundtrip
  const userRecord = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      githubApp: {
        select: {
          installationId: true,
          accountLogin: true,
          createdAt: true,
        },
      },
      aiConfig: {
        select: {
          provider: true,
          model: true,
          thinkingPower: true,
          baseUrl: true,
          apiKeyHint: true,
          updatedAt: true,
        },
      },
    },
  });

  const installation: GithubInstallationStatus = userRecord?.githubApp
    ? {
        connected: true,
        accountLogin: userRecord.githubApp.accountLogin,
        installedAt: userRecord.githubApp.createdAt.toISOString(),
      }
    : { connected: false, accountLogin: null, installedAt: null };

  const aiConfig: PublicUserAiConfig | null = userRecord?.aiConfig
    ? {
        provider: isAiProviderId(userRecord.aiConfig.provider)
          ? userRecord.aiConfig.provider
          : "rapidrouter",
        model: userRecord.aiConfig.model,
        thinkingPower: isThinkingPower(userRecord.aiConfig.thinkingPower)
          ? userRecord.aiConfig.thinkingPower
          : "medium",
        baseUrl: userRecord.aiConfig.baseUrl,
        apiKeyHint: userRecord.aiConfig.apiKeyHint,
        updatedAt: userRecord.aiConfig.updatedAt.toISOString(),
      }
    : null;

  const usage = await getSettingsUsage(
    userRecord?.githubApp?.installationId ?? null
  );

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
        usage={usage}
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
