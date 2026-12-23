import { getGithubApp } from "@/features/github/utils/github-app";
import { prisma } from "@/utils/db";

export type RecentPrItem = {
  id: string;
  repoFullName: string;
  prNumber: number;
  title: string;
  authorLogin: string | null;
  status: string;
  reviewAt: string | null;
  updatedAt: string;
  hasReview: boolean;
};

export type RecentSyncItem = {
  id: string;
  repoFullName: string;
  branch: string;
  status: string;
  chunkCount: number;
  syncedAt: string | null;
  updatedAt: string;
};

export type DashboardStats = {
  totalRepos: number | null;
  syncedRepos: number;
  syncingRepos: number;
  failedRepos: number;
  totalChunks: number;
  totalPrs: number;
  reviewedPrs: number;
  activePrs: number;
  failedPrs: number;
  recentPrs: RecentPrItem[];
  recentSyncs: RecentSyncItem[];
};

const EMPTY_STATS: DashboardStats = {
  totalRepos: null,
  syncedRepos: 0,
  syncingRepos: 0,
  failedRepos: 0,
  totalChunks: 0,
  totalPrs: 0,
  reviewedPrs: 0,
  activePrs: 0,
  failedPrs: 0,
  recentPrs: [],
  recentSyncs: [],
};

const GITHUB_TIMEOUT_MS = 8000;

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("GitHub request timed out")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function getTotalGithubRepos(
  installationId: number
): Promise<number | null> {
  try {
    const app = getGithubApp();
    const result = await withTimeout(
      (async () => {
        const octokit = await app.getInstallationOctokit(installationId);
        const { data } = await octokit.request("GET /installation/repositories", {
          per_page: 1,
          page: 1,
        });
        return data.total_count;
      })(),
      GITHUB_TIMEOUT_MS
    );
    return result;
  } catch (error) {
    console.warn("Could not load total GitHub repos:", error);
    return null;
  }
}

export async function getSettingsUsage(installationId: number | null) {
  if (!installationId) {
    return { syncedRepos: 0, totalPrs: 0, reviewedPrs: 0 };
  }

  const [syncedRepos, totalPrs, reviewedPrs] = await Promise.all([
    prisma.repoSync.count({ where: { installationId, status: "synced" } }),
    prisma.pull_request.count({ where: { installationId } }),
    prisma.pull_request.count({ where: { installationId, Status: "reviewed" } }),
  ]);

  return { syncedRepos, totalPrs, reviewedPrs };
}

export async function getDashboardStats(
  installationId: number | null
): Promise<DashboardStats> {
  if (!installationId) {
    return EMPTY_STATS;
  }

  const [
    totalRepos,
    syncedRepos,
    syncingRepos,
    failedRepos,
    activePrs,
    failedPrs,
    recentPrRows,
    recentSyncRows,
  ] = await Promise.all([
    getTotalGithubRepos(installationId),
    prisma.repoSync.count({
      where: { installationId, status: "synced" },
    }),
    prisma.repoSync.count({
      where: { installationId, status: { in: ["pending", "syncing"] } },
    }),
    prisma.repoSync.count({
      where: { installationId, status: "failed" },
    }),
    prisma.pull_request.count({
      where: { installationId, Status: { in: ["pending", "processing"] } },
    }),
    prisma.pull_request.count({
      where: { installationId, Status: "failed" },
    }),
    prisma.pull_request.findMany({
      where: { installationId },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        repoFullName: true,
        prNumber: true,
        title: true,
        authorLogin: true,
        Status: true,
        reviewAt: true,
        updatedAt: true,
        reviewComment: true,
      },
    }),
    prisma.repoSync.findMany({
      where: { installationId },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        repoFullName: true,
        branch: true,
        status: true,
        chunkCount: true,
        syncedAt: true,
        updatedAt: true,
      },
    }),
  ]);

  return {
    totalRepos,
    syncedRepos,
    syncingRepos,
    failedRepos,
    totalChunks: 0,
    totalPrs: 0,
    reviewedPrs: 0,
    activePrs,
    failedPrs,
    recentPrs: recentPrRows.map((row) => ({
      id: row.id,
      repoFullName: row.repoFullName,
      prNumber: row.prNumber,
      title: row.title,
      authorLogin: row.authorLogin,
      status: row.Status,
      reviewAt: row.reviewAt ? row.reviewAt.toISOString() : null,
      updatedAt: row.updatedAt.toISOString(),
      hasReview: Boolean(row.reviewComment),
    })),
    recentSyncs: recentSyncRows.map((row) => ({
      id: row.id,
      repoFullName: row.repoFullName,
      branch: row.branch,
      status: row.status,
      chunkCount: row.chunkCount,
      syncedAt: row.syncedAt ? row.syncedAt.toISOString() : null,
      updatedAt: row.updatedAt.toISOString(),
    })),
  };
}
