import { cacheLife } from "next/cache";
import { getGithubApp } from "@/features/github/utils/github-app";
import {
  FREE_MAX_MONTHLY_REVIEWS,
  getMonthlyReviewUsage,
} from "@/features/repo-sync/server/quota";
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
  monthlyReviewsUsed: number;
  monthlyReviewLimit: number;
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
  monthlyReviewsUsed: 0,
  monthlyReviewLimit: FREE_MAX_MONTHLY_REVIEWS,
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
  "use cache";
  cacheLife("minutes");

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
  "use cache";
  cacheLife("seconds");

  if (!installationId) {
    return {
      syncedRepos: 0,
      totalPrs: 0,
      reviewedPrs: 0,
      monthlyReviewsUsed: 0,
      monthlyReviewLimit: FREE_MAX_MONTHLY_REVIEWS,
    };
  }

  // Lightweight cached queries for Settings usage snapshot
  const [syncedRepos, prGroups, monthlyUsage] = await Promise.all([
    prisma.repoSync.count({ where: { installationId, status: "synced" } }),
    prisma.pull_request.groupBy({
      by: ["Status"],
      where: { installationId },
      _count: { _all: true },
    }),
    getMonthlyReviewUsage(installationId),
  ]);

  let totalPrs = 0;
  let reviewedPrs = 0;
  for (const group of prGroups) {
    totalPrs += group._count._all;
    if (group.Status === "reviewed") {
      reviewedPrs += group._count._all;
    }
  }

  return {
    syncedRepos,
    totalPrs,
    reviewedPrs,
    monthlyReviewsUsed: monthlyUsage.used,
    monthlyReviewLimit: monthlyUsage.limit,
  };
}

async function getDashboardDbStats(installationId: number) {
  "use cache";
  cacheLife("seconds");

  // Lightweight parallel queries for Dashboard Overview
  const [repoGroups, prGroups, recentPrRows, recentSyncRows, monthlyUsage] =
    await Promise.all([
      prisma.repoSync.groupBy({
        by: ["status"],
        where: { installationId },
        _count: { _all: true },
      }),
      prisma.pull_request.groupBy({
        by: ["Status"],
        where: { installationId },
        _count: { _all: true },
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
      getMonthlyReviewUsage(installationId),
    ]);

  let syncedRepos = 0;
  let syncingRepos = 0;
  let failedRepos = 0;
  for (const group of repoGroups) {
    if (group.status === "synced") syncedRepos += group._count._all;
    else if (group.status === "pending" || group.status === "syncing") {
      syncingRepos += group._count._all;
    } else if (group.status === "failed") failedRepos += group._count._all;
  }

  let activePrs = 0;
  let failedPrs = 0;
  for (const group of prGroups) {
    if (group.Status === "pending" || group.Status === "processing") {
      activePrs += group._count._all;
    } else if (group.Status === "failed") failedPrs += group._count._all;
  }

  return {
    syncedRepos,
    syncingRepos,
    failedRepos,
    monthlyReviewsUsed: monthlyUsage.used,
    monthlyReviewLimit: monthlyUsage.limit,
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
      hasReview: Boolean(row.reviewAt),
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

export async function getDashboardStats(
  installationId: number | null
): Promise<DashboardStats> {
  if (!installationId) {
    return EMPTY_STATS;
  }

  const [totalRepos, dbStats] = await Promise.all([
    getTotalGithubRepos(installationId),
    getDashboardDbStats(installationId),
  ]);

  return {
    totalRepos,
    totalChunks: 0,
    totalPrs: 0,
    reviewedPrs: 0,
    ...dbStats,
  };
}
