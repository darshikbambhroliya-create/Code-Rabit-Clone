import { prisma } from "@/utils/db";

export const FREE_MAX_REPOS = 2;
export const RESYNC_COOLDOWN_MINUTES = 15;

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
  const [existing, syncedRepos] = await Promise.all([
    prisma.repoSync.findUnique({
      where: { repoFullName },
      select: { installationId: true, status: true, syncedAt: true },
    }),
    prisma.repoSync.count({
      where: { installationId, status: "synced" },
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

  // Block adding a 3rd repo (allow re-syncing an existing synced repo)
  if (!isResync && syncedRepos >= FREE_MAX_REPOS) {
    return {
      allowed: false,
      code: "repo_limit",
      reason: `All ${FREE_MAX_REPOS} repo slots are used. Remove a synced repo to add another.`,
    };
  }

  return {
    allowed: true,
    isResync,
  };
}
