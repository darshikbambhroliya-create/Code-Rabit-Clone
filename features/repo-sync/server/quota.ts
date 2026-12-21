import { startOfMonth } from "date-fns";
import { prisma } from "@/utils/db";

export const FREE_MAX_REPOS = 2;
export const FREE_MAX_CHUNKS = 600;
export const FREE_MONTHLY_REVIEWS = 5;
export const RESYNC_COOLDOWN_MINUTES = 15;

export type VectorQuotaSummary = {
  syncedRepos: number;
  maxRepos: number;
  chunksUsed: number;
  maxChunks: number;
  reviewsThisMonth: number;
  maxReviews: number;
};

export type RepoSyncQuotaResult =
  | { allowed: true; remainingChunks: number; isResync: boolean }
  | {
      allowed: false;
      code: "cooldown" | "repo_limit" | "chunk_limit";
      reason: string;
    };

export async function getChunksUsedByOtherRepos(
  installationId: number,
  excludeRepoFullName?: string
): Promise<number> {
  const agg = await prisma.repoSync.aggregate({
    where: {
      installationId,
      ...(excludeRepoFullName
        ? { repoFullName: { not: excludeRepoFullName } }
        : {}),
    },
    _sum: { chunkCount: true },
  });

  return agg._sum.chunkCount ?? 0;
}

export async function getVectorQuotaSummary(
  installationId: number
): Promise<VectorQuotaSummary> {
  const [syncedRepos, chunksUsed, reviewsThisMonth] = await Promise.all([
    prisma.repoSync.count({
      where: { installationId, status: "synced" },
    }),
    getChunksUsedByOtherRepos(installationId),
    prisma.pull_request.count({
      where: {
        installationId,
        Status: "reviewed",
        reviewAt: { gte: startOfMonth(new Date()) },
      },
    }),
  ]);

  return {
    syncedRepos,
    maxRepos: FREE_MAX_REPOS,
    chunksUsed,
    maxChunks: FREE_MAX_CHUNKS,
    reviewsThisMonth,
    maxReviews: FREE_MONTHLY_REVIEWS,
  };
}

export async function checkRepoSyncQuota(
  installationId: number,
  repoFullName: string
): Promise<RepoSyncQuotaResult> {
  const [existing, syncedRepos, otherReposChunks] = await Promise.all([
    prisma.repoSync.findUnique({
      where: { repoFullName },
      select: { installationId: true, status: true, syncedAt: true },
    }),
    prisma.repoSync.count({
      where: { installationId, status: "synced" },
    }),
    getChunksUsedByOtherRepos(installationId, repoFullName),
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

  // Block adding a 3rd repo (allow re-syncing an existing synced repo)
  if (!isResync && syncedRepos >= FREE_MAX_REPOS) {
    return {
      allowed: false,
      code: "repo_limit",
      reason: `All ${FREE_MAX_REPOS} repo slots are used. Remove a synced repo to add another.`,
    };
  }

  // Re-sync overwrites this repo's namespace, so exclude its old chunkCount
  const remainingChunks = FREE_MAX_CHUNKS - otherReposChunks;
  if (remainingChunks <= 0) {
    return {
      allowed: false,
      code: "chunk_limit",
      reason: "Storage is full. Remove a synced repo to free up space.",
    };
  }

  return {
    allowed: true,
    remainingChunks,
    isResync,
  };
}

export async function checkReviewQuota(
  installationId: number
): Promise<{ allowed: true } | { allowed: false; reason: string }> {
  const used = await prisma.pull_request.count({
    where: {
      installationId,
      Status: "reviewed",
      reviewAt: { gte: startOfMonth(new Date()) },
    },
  });

  if (used >= FREE_MONTHLY_REVIEWS) {
    return {
      allowed: false,
      reason: `Skipped: Free plan limit of ${FREE_MONTHLY_REVIEWS} AI PR reviews this month reached.`,
    };
  }

  return { allowed: true };
}
