import { prisma } from "@/utils/db";

export const FREE_MAX_REPOS = 2;
export const RESYNC_COOLDOWN_MINUTES = 15;
export const FREE_MAX_MONTHLY_REVIEWS = 20;
const ROLLING_WINDOW_DAYS = 30;

export type MonthlyReviewQuotaSummary = {
  used: number;
  limit: number;
  remaining: number;
  windowDays: number;
};

export type MonthlyReviewQuotaResult =
  | { allowed: true; used: number; limit: number }
  | {
      allowed: false;
      code: "monthly_limit";
      used: number;
      limit: number;
      reason: string;
    };

function getRollingWindowStart(now = new Date()) {
  return new Date(now.getTime() - ROLLING_WINDOW_DAYS * 24 * 60 * 60 * 1000);
}

export async function getMonthlyReviewUsage(
  installationId: number
): Promise<MonthlyReviewQuotaSummary> {
  const windowStart = getRollingWindowStart();
  const used = await prisma.pull_request.count({
    where: {
      installationId,
      Status: "reviewed",
      reviewAt: { gte: windowStart },
    },
  });

  return {
    used,
    limit: FREE_MAX_MONTHLY_REVIEWS,
    remaining: Math.max(0, FREE_MAX_MONTHLY_REVIEWS - used),
    windowDays: ROLLING_WINDOW_DAYS,
  };
}

export async function checkMonthlyReviewQuota(
  installationId: number
): Promise<MonthlyReviewQuotaResult> {
  const { used, limit, windowDays } =
    await getMonthlyReviewUsage(installationId);

  if (used >= limit) {
    return {
      allowed: false,
      code: "monthly_limit",
      used,
      limit,
      reason: `Review limit reached (${used}/${limit} AI PR reviews used in the last ${windowDays} days). Slots free up as older reviews age past ${windowDays} days.`,
    };
  }

  return {
    allowed: true,
    used,
    limit,
  };
}

export type VectorQuotaSummary = {
  syncedRepos: number;
  maxRepos: number;
};

export type RepoSyncQuotaResult =
  | { allowed: true; isResync: boolean }
  | {
      allowed: false;
      code: "cooldown" | "repo_limit";
      reason: string;
    };

export async function getVectorQuotaSummary(
  installationId: number
): Promise<VectorQuotaSummary> {
  const syncedRepos = await prisma.repoSync.count({
    where: { installationId, status: "synced" },
  });

  return {
    syncedRepos,
    maxRepos: FREE_MAX_REPOS,
  };
}

export async function checkRepoSyncQuota(
  installationId: number,
  repoFullName: string
): Promise<RepoSyncQuotaResult> {
  const [existing, usedSlots] = await Promise.all([
    prisma.repoSync.findUnique({
      where: { repoFullName },
      select: { installationId: true, status: true, syncedAt: true },
    }),
    // Count pending + syncing + synced repos (excluding this repo) so rapid clicks can't bypass the 2-repo limit
    prisma.repoSync.count({
      where: {
        installationId,
        repoFullName: { not: repoFullName },
        status: { in: ["pending", "syncing", "synced"] },
      },
    }),
  ]);

  const isOwnedExisting = existing && existing.installationId === installationId;
  const isResync = Boolean(isOwnedExisting && existing.status === "synced");

  // Cooldown prevents spamming full re-embeddings on Pinecone
  if (isResync && existing?.syncedAt) {
    const cooldownMs = RESYNC_COOLDOWN_MINUTES * 60 * 1000;
    const elapsedMs = Date.now() - existing.syncedAt.getTime();
    if (elapsedMs < cooldownMs) {
      const waitMinutes = Math.ceil((cooldownMs - elapsedMs) / 60_000);
      return {
        allowed: false,
        code: "cooldown",
        reason: `Please wait ${waitMinutes} min before re-syncing ${repoFullName}.`,
      };
    }
  }

  // Block adding a 3rd repo while 2 other repos are synced or currently syncing
  if (usedSlots >= FREE_MAX_REPOS) {
    return {
      allowed: false,
      code: "repo_limit",
      reason: `All ${FREE_MAX_REPOS} repo slots are used. Remove a synced repo (or cancel a running sync) to add another.`,
    };
  }

  return {
    allowed: true,
    isResync,
  };
}
