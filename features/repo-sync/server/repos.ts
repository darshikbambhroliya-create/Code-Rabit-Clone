import { inngest } from "@/app/inngest/client";
import { getUserByInstallationId } from "@/features/github/action/installation";
import { getGithubApp } from "@/features/github/utils/github-app";
import { recordActivity } from "@/features/history/server/log";
import { prisma } from "@/utils/db";
import { getPineconeIndex } from "@/utils/pinecone";
import { buildRepoNamespace } from "./RepoSyncFunction";

export type GithubRepo = {
    /** GitHub's numeric repo id, stored as a string for consistency with other ids. */
    id: string;
    /** Short repo name without owner, e.g. `my-app`. */
    name: string;
    /** Full name with owner, e.g. `acme/my-app`. */
    fullName: string;
    /** Whether the repo is public or private on GitHub. */
    visibility: "public" | "private";
    /** Default branch GitHub reports (usually `main` or `master`). */
    defaultBranch: string;
    /** ISO timestamp of last activity on the repo. */
    updatedAt: string;
    /** Primary language from GitHub, or null if unknown. */
    language: string | null;
    /** Star count from GitHub's `stargazers_count`. */
    stars: number;
};
const REPOS_PER_PAGE = 100;

function getRepoVisibility(isPrivate?: boolean): GithubRepo["visibility"] {
    if (isPrivate) {
        return "private";
    }

    return "public";
}
export type InstallationReposPage = {
    repos: GithubRepo[];
    totalCount: number;
    page: number;
    hasMore: boolean;
};


function mapRepo(repo: {
    id: number | bigint;
    name: string;
    full_name: string;
    private?: boolean;
    default_branch?: string;
    updated_at?: string | null;
    language?: string | null;
    stargazers_count?: number | null;
}): GithubRepo {
    return {
        id: String(repo.id),
        name: repo.name,
        fullName: repo.full_name,
        visibility: getRepoVisibility(repo.private),
        defaultBranch: repo.default_branch ?? "main",
        updatedAt: repo.updated_at ?? new Date().toISOString(),
        language: repo.language ?? null,
        stars: repo.stargazers_count ?? 0,
    };
}
export async function getInstallationReposPage(
    installationId: number,
    page = 1
): Promise<InstallationReposPage> {
    const app = getGithubApp();
    
    const octokit = await app.getInstallationOctokit(installationId);
    const { data } = await octokit.request("GET /installation/repositories", {
        per_page: REPOS_PER_PAGE,
        page,
    });

    const totalCount = data.total_count;
    const repos = data.repositories.map(mapRepo);

    return {
        repos,
        totalCount,
        page,
        hasMore: page * REPOS_PER_PAGE < totalCount,
    };
}
export async function cancelRepoSync(
  installationId: number,
  repoFullName: string
) {
  const repoSync = await prisma.repoSync.findUnique({
    where: { repoFullName },
    select: { id: true, installationId: true, branch: true },
  });

  if (!repoSync || repoSync.installationId !== installationId) {
    return;
  }

  // Reset DB status first so stuck "pending"/"syncing" rows always unlock
  await prisma.repoSync.update({
    where: { id: repoSync.id },
    data: { status: "failed" },
  });

  const cancelUserId = await getUserByInstallationId(installationId);
  await recordActivity({
    userId: cancelUserId,
    installationId,
    category: "sync",
    action: "cancelled",
    status: "warning",
    target: repoFullName,
    summary: `Sync cancelled on branch ${repoSync.branch}.`,
  });

  try {
    await inngest.send({
      name: "repo/sync.cancelled",
      data: { repoSyncId: repoSync.id },
    });
  } catch (error) {
    console.warn("Could not send repo/sync.cancelled event to Inngest:", error);
  }
}

export async function unsyncRepo(
  installationId: number,
  repoFullName: string
): Promise<{ freedChunks: number }> {
  const repoSync = await prisma.repoSync.findUnique({
    where: { repoFullName },
    select: {
      id: true,
      installationId: true,
      status: true,
      chunkCount: true,
    },
  });

  if (!repoSync || repoSync.installationId !== installationId) {
    return { freedChunks: 0 };
  }

  // Stop any in-flight sync run for this repo (best-effort)
  if (repoSync.status === "pending" || repoSync.status === "syncing") {
    try {
      await inngest.send({
        name: "repo/sync.cancelled",
        data: { repoSyncId: repoSync.id },
      });
    } catch (error) {
      console.warn(
        "Could not send repo/sync.cancelled before unsync:",
        error
      );
    }
  }

  // Delete all vectors in Pinecone for this repo namespace
  const namespace = buildRepoNamespace(repoFullName);
  const index = getPineconeIndex(namespace);

  try {
    await index.documents.delete({ deleteAll: true });
  } catch (error) {
    const status =
      error && typeof error === "object" && "status" in error
        ? error.status
        : undefined;
    if (status !== 404) {
      throw error;
    }
  }

  // Remove the RepoSync record to free 1 repo slot + all chunk quota
  await prisma.repoSync.delete({
    where: { id: repoSync.id },
  });

  // Keep a permanent history entry even after the repo is removed
  const ownerUserId = await getUserByInstallationId(installationId);
  await recordActivity({
    userId: ownerUserId,
    installationId,
    category: "sync",
    action: "removed",
    status: "info",
    target: repoFullName,
    summary: "Removed by user (freed 1 repo slot). Past sync history preserved.",
  });

  return { freedChunks: repoSync.chunkCount };
}