import { prisma } from "@/utils/db";

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  createdAt: string;
  githubConnected: boolean;
  githubLogin: string | null;
  syncedRepos: number;
  totalPrs: number;
  reviewedPrs: number;
  byokProvider: string | null;
  byokModel: string | null;
  byokHint: string | null;
};

export type AdminDayActivity = {
  dateKey: string;
  label: string;
  prs: number;
  signups: number;
};

export type AdminProviderStat = {
  provider: string;
  count: number;
};

export type AdminFailureItem = {
  id: string;
  kind: "sync" | "pr";
  repoFullName: string;
  title: string;
  detail: string;
  updatedAt: string;
};

export type AdminActivityKind =
  | "user_registered"
  | "sync_completed"
  | "sync_failed"
  | "pr_reviewed"
  | "pr_failed"
  | "sync_running"
  | "pr_pending";

export type AdminActivityItem = {
  id: string;
  kind: AdminActivityKind;
  label: string;
  subject: string;
  reason: string | null;
  status: string;
  updatedAt: string;
};

export type AdminPrStatusItem = {
  id: string;
  repoFullName: string;
  prNumber: number;
  status: string;
  /** Only populated when status === "failed" — never exposes AI review text. */
  failureReason: string | null;
  updatedAt: string;
};

export type AdminMetrics = {
  totalUsers: number;
  newUsers7d: number;
  connectedGithubUsers: number;
  byokUsers: number;
  usersWithSyncedRepo: number;
  usersWithReview: number;
  connectedRepos: number;
  syncOperations: number;
  syncedRepos: number;
  syncingRepos: number;
  failedRepos: number;
  totalPrs: number;
  reviewedPrs: number;
  failedPrs: number;
  failureRate: number;
  providerStats: AdminProviderStat[];
  topModels: Array<{ model: string; count: number }>;
  dailyActivity: AdminDayActivity[];
  users: AdminUserRow[];
  prStatusFeed: AdminPrStatusItem[];
  recentFailures: AdminFailureItem[];
  recentActivity: AdminActivityItem[];
};

function toDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatDayLabel(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function sanitizeFailureReason(text?: string | null): string {
  if (!text || !text.trim()) {
    return "PR review failed (no error details recorded).";
  }
  const cleaned = text.replace(/\s+/g, " ").trim();
  return cleaned.length > 180 ? `${cleaned.slice(0, 180)}...` : cleaned;
}

export async function getAdminMetrics(): Promise<AdminMetrics> {
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 7);

  const fourteenDaysAgo = new Date(now);
  fourteenDaysAgo.setDate(now.getDate() - 13);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  // Privacy-safe queries: never selects encryptedApiKey, and only reads failure reason when Status === "failed"
  const [
    users,
    repoSyncs,
    pullRequests,
    recentFailedSyncs,
    recentFailedPrs,
    recentSyncs,
    recentPrs,
  ] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        createdAt: true,
        githubApp: {
          select: {
            installationId: true,
            accountLogin: true,
          },
        },
        aiConfig: {
          select: {
            provider: true,
            model: true,
            apiKeyHint: true,
          },
        },
      },
    }),
    prisma.repoSync.findMany({
      select: {
        installationId: true,
        status: true,
      },
    }),
    prisma.pull_request.findMany({
      select: {
        installationId: true,
        Status: true,
        createdAt: true,
      },
    }),
    prisma.repoSync.findMany({
      where: { status: "failed" },
      orderBy: { updatedAt: "desc" },
      take: 6,
      select: {
        id: true,
        repoFullName: true,
        branch: true,
        updatedAt: true,
      },
    }),
    prisma.pull_request.findMany({
      where: { Status: "failed" },
      orderBy: { updatedAt: "desc" },
      take: 8,
      select: {
        id: true,
        repoFullName: true,
        prNumber: true,
        reviewComment: true,
        updatedAt: true,
      },
    }),
    prisma.repoSync.findMany({
      orderBy: { updatedAt: "desc" },
      take: 6,
      select: {
        id: true,
        repoFullName: true,
        branch: true,
        status: true,
        updatedAt: true,
      },
    }),
    prisma.pull_request.findMany({
      orderBy: { updatedAt: "desc" },
      take: 12,
      select: {
        id: true,
        repoFullName: true,
        prNumber: true,
        Status: true,
        updatedAt: true,
      },
    }),
  ]);

  // Build lookup of failure reasons strictly for failed PRs (never exposes AI review text)
  const failedReasonByPrId = new Map<string, string>();
  for (const failedPr of recentFailedPrs) {
    failedReasonByPrId.set(
      failedPr.id,
      sanitizeFailureReason(failedPr.reviewComment)
    );
  }

  // Per-installation counters
  const syncedByInstall = new Map<number, number>();
  const prsByInstall = new Map<number, number>();
  const reviewedByInstall = new Map<number, number>();

  let syncedRepos = 0;
  let syncingRepos = 0;
  let failedRepos = 0;

  for (const sync of repoSyncs) {
    if (sync.status === "synced") {
      syncedRepos += 1;
      syncedByInstall.set(
        sync.installationId,
        (syncedByInstall.get(sync.installationId) ?? 0) + 1
      );
    } else if (sync.status === "pending" || sync.status === "syncing") {
      syncingRepos += 1;
    } else if (sync.status === "failed") {
      failedRepos += 1;
    }
  }

  let reviewedPrs = 0;
  let failedPrs = 0;

  for (const pr of pullRequests) {
    prsByInstall.set(
      pr.installationId,
      (prsByInstall.get(pr.installationId) ?? 0) + 1
    );
    if (pr.Status === "reviewed") {
      reviewedPrs += 1;
      reviewedByInstall.set(
        pr.installationId,
        (reviewedByInstall.get(pr.installationId) ?? 0) + 1
      );
    } else if (pr.Status === "failed") {
      failedPrs += 1;
    }
  }

  const totalJobs = repoSyncs.length + pullRequests.length;
  const failureRate =
    totalJobs > 0
      ? Math.round(((failedRepos + failedPrs) / totalJobs) * 100)
      : 0;

  // Provider & model breakdown
  const providerCounts = new Map<string, number>();
  const modelCounts = new Map<string, number>();

  let newUsers7d = 0;
  let connectedGithubUsers = 0;
  let byokUsers = 0;
  let usersWithSyncedRepo = 0;
  let usersWithReview = 0;

  const userRows: AdminUserRow[] = users.map((user) => {
    if (user.createdAt >= sevenDaysAgo) {
      newUsers7d += 1;
    }

    const installId = user.githubApp?.installationId;
    const userSynced = installId ? (syncedByInstall.get(installId) ?? 0) : 0;
    const userTotalPrs = installId ? (prsByInstall.get(installId) ?? 0) : 0;
    const userReviewedPrs = installId
      ? (reviewedByInstall.get(installId) ?? 0)
      : 0;

    if (user.githubApp) connectedGithubUsers += 1;
    if (user.aiConfig) {
      byokUsers += 1;
      providerCounts.set(
        user.aiConfig.provider,
        (providerCounts.get(user.aiConfig.provider) ?? 0) + 1
      );
      modelCounts.set(
        user.aiConfig.model,
        (modelCounts.get(user.aiConfig.model) ?? 0) + 1
      );
    }
    if (userSynced > 0) usersWithSyncedRepo += 1;
    if (userReviewedPrs > 0) usersWithReview += 1;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      createdAt: user.createdAt.toISOString(),
      githubConnected: Boolean(user.githubApp),
      githubLogin: user.githubApp?.accountLogin ?? null,
      syncedRepos: userSynced,
      totalPrs: userTotalPrs,
      reviewedPrs: userReviewedPrs,
      byokProvider: user.aiConfig?.provider ?? null,
      byokModel: user.aiConfig?.model ?? null,
      byokHint: user.aiConfig?.apiKeyHint ?? null,
    };
  });

  const providerStats = Array.from(providerCounts.entries())
    .map(([provider, count]) => ({ provider, count }))
    .sort((a, b) => b.count - a.count);

  const topModels = Array.from(modelCounts.entries())
    .map(([model, count]) => ({ model, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Build 14-day activity chart buckets
  const dayMap = new Map<string, AdminDayActivity>();
  for (let i = 0; i < 14; i += 1) {
    const day = new Date(fourteenDaysAgo);
    day.setDate(fourteenDaysAgo.getDate() + i);
    const key = toDayKey(day);
    dayMap.set(key, {
      dateKey: key,
      label: formatDayLabel(day),
      prs: 0,
      signups: 0,
    });
  }

  for (const pr of pullRequests) {
    const bucket = dayMap.get(toDayKey(pr.createdAt));
    if (bucket) bucket.prs += 1;
  }

  for (const user of users) {
    const bucket = dayMap.get(toDayKey(user.createdAt));
    if (bucket) bucket.signups += 1;
  }

  const dailyActivity = Array.from(dayMap.values());

  // Privacy-safe PR review status feed (reviewed vs failed + short failure reason ONLY)
  const prStatusFeed: AdminPrStatusItem[] = recentPrs.map((pr) => ({
    id: pr.id,
    repoFullName: pr.repoFullName,
    prNumber: pr.prNumber,
    status: pr.Status,
    failureReason:
      pr.Status === "failed"
        ? (failedReasonByPrId.get(pr.id) ?? "PR review failed.")
        : null,
    updatedAt: pr.updatedAt.toISOString(),
  }));

  // Combine failures newest-first (no PR titles/review content exposed)
  const recentFailures: AdminFailureItem[] = [
    ...recentFailedSyncs.map((sync) => ({
      id: `sync-${sync.id}`,
      kind: "sync" as const,
      repoFullName: sync.repoFullName,
      title: `Repository sync failed (${sync.branch})`,
      detail: "Repository sync ended in failed state.",
      updatedAt: sync.updatedAt.toISOString(),
    })),
    ...recentFailedPrs.map((pr) => ({
      id: `pr-${pr.id}`,
      kind: "pr" as const,
      repoFullName: pr.repoFullName,
      title: `PR #${pr.prNumber} review failed`,
      detail: sanitizeFailureReason(pr.reviewComment),
      updatedAt: pr.updatedAt.toISOString(),
    })),
  ]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 8);

  // Unified Recent Activity feed (signups + syncs + PR statuses — zero review content)
  const recentActivity: AdminActivityItem[] = [
    ...users.slice(0, 5).map((user) => ({
      id: `user-${user.id}`,
      kind: "user_registered" as const,
      label: "New user registered",
      subject: user.githubApp?.accountLogin
        ? `@${user.githubApp.accountLogin}`
        : user.name,
      reason: null,
      status: "registered",
      updatedAt: user.createdAt.toISOString(),
    })),
    ...recentSyncs.map((sync) => {
      const kind: AdminActivityKind =
        sync.status === "synced"
          ? "sync_completed"
          : sync.status === "failed"
            ? "sync_failed"
            : "sync_running";
      const label =
        sync.status === "synced"
          ? "Repository sync completed"
          : sync.status === "failed"
            ? "Repository sync failed"
            : `Repository sync ${sync.status}`;

      return {
        id: `sync-${sync.id}`,
        kind,
        label,
        subject: `${sync.repoFullName} (${sync.branch})`,
        reason:
          sync.status === "failed" ? "Sync job ended in failed state." : null,
        status: sync.status,
        updatedAt: sync.updatedAt.toISOString(),
      };
    }),
    ...recentPrs.map((pr) => {
      const kind: AdminActivityKind =
        pr.Status === "reviewed"
          ? "pr_reviewed"
          : pr.Status === "failed"
            ? "pr_failed"
            : "pr_pending";
      const label =
        pr.Status === "reviewed"
          ? "PR review generated"
          : pr.Status === "failed"
            ? "PR review failed"
            : `PR review ${pr.Status}`;

      return {
        id: `pr-${pr.id}`,
        kind,
        label,
        subject: `${pr.repoFullName} #${pr.prNumber}`,
        reason:
          pr.Status === "failed"
            ? (failedReasonByPrId.get(pr.id) ?? "PR review failed.")
            : null,
        status: pr.Status,
        updatedAt: pr.updatedAt.toISOString(),
      };
    }),
  ]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 10);

  return {
    totalUsers: users.length,
    newUsers7d,
    connectedGithubUsers,
    byokUsers,
    usersWithSyncedRepo,
    usersWithReview,
    connectedRepos: repoSyncs.length,
    syncOperations: syncedRepos + syncingRepos + failedRepos,
    syncedRepos,
    syncingRepos,
    failedRepos,
    totalPrs: pullRequests.length,
    reviewedPrs,
    failedPrs,
    failureRate,
    providerStats,
    topModels,
    dailyActivity,
    users: userRows,
    prStatusFeed,
    recentFailures,
    recentActivity,
  };
}
