import { cacheLife } from "next/cache";
import { getGithubApp } from "@/features/github/utils/github-app";
import { prisma } from "@/utils/db";

export type PullRequestState = "open" | "closed" | "merged" | null;

export type PullRequestHistoryItem = {
  id: string;
  repoFullName: string;
  prNumber: number;
  title: string;
  authorLogin: string | null;
  headSha: string;
  baseBranch: string;
  status: string;
  reviewComment: string | null;
  reviewAt: string | null;
  createdAt: string;
  updatedAt: string;
  prState: PullRequestState;
  mergedByLogin: string | null;
  mergedAt: string | null;
};

const MAX_GITHUB_LOOKUPS = 15;
const GITHUB_LOOKUP_TIMEOUT_MS = 6000;

type LivePrState = {
  prState: PullRequestState;
  mergedByLogin: string | null;
  mergedAt: string | null;
};

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("GitHub PR status lookup timed out")),
          ms
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchGithubPrStates(
  installationId: number,
  targets: Array<{ id: string; repoFullName: string; prNumber: number }>
): Promise<Record<string, LivePrState>> {
  "use cache";
  cacheLife("minutes");

  const result: Record<string, LivePrState> = {};

  if (targets.length === 0) {
    return result;
  }

  try {
    const app = getGithubApp();
    const octokit = await withTimeout(
      app.getInstallationOctokit(installationId),
      GITHUB_LOOKUP_TIMEOUT_MS
    );

    const settled = await Promise.allSettled(
      targets.slice(0, MAX_GITHUB_LOOKUPS).map(async (row) => {
        const [owner, repo] = row.repoFullName.split("/");
        if (!owner || !repo) {
          return null;
        }

        const { data } = await withTimeout(
          octokit.request("GET /repos/{owner}/{repo}/pulls/{pull_number}", {
            owner,
            repo,
            pull_number: row.prNumber,
          }),
          GITHUB_LOOKUP_TIMEOUT_MS
        );

        const prState: PullRequestState = data.merged
          ? "merged"
          : data.state === "closed"
            ? "closed"
            : "open";

        return {
          id: row.id,
          prState,
          mergedByLogin: data.merged_by?.login ?? null,
          mergedAt: data.merged_at ?? null,
        };
      })
    );

    for (const item of settled) {
      if (item.status === "fulfilled" && item.value) {
        result[item.value.id] = {
          prState: item.value.prState,
          mergedByLogin: item.value.mergedByLogin,
          mergedAt: item.value.mergedAt,
        };
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn("Could not fetch live GitHub PR statuses:", message);
  }

  return result;
}

export async function getPullRequestHistory(
  installationId: number
): Promise<PullRequestHistoryItem[]> {
  const syncedRepos = await prisma.repoSync.findMany({
    where: { installationId, status: "synced" },
    select: { repoFullName: true },
  });

  const syncedRepoNames = syncedRepos.map((repo) => repo.repoFullName);
  if (syncedRepoNames.length === 0) {
    return [];
  }

  const rows = await prisma.pull_request.findMany({
    where: {
      installationId,
      repoFullName: { in: syncedRepoNames },
    },
    orderBy: { updatedAt: "desc" },
  });

  const targets = rows.slice(0, MAX_GITHUB_LOOKUPS).map((row) => ({
    id: row.id,
    repoFullName: row.repoFullName,
    prNumber: row.prNumber,
  }));
  const liveStates = await fetchGithubPrStates(installationId, targets);

  return rows.map((row) => {
    const live = liveStates[row.id];

    return {
      id: row.id,
      repoFullName: row.repoFullName,
      prNumber: row.prNumber,
      title: row.title,
      authorLogin: row.authorLogin,
      headSha: row.headSha,
      baseBranch: row.baseBranch,
      status: row.Status,
      reviewComment: row.reviewComment,
      reviewAt: row.reviewAt ? row.reviewAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      prState: live?.prState ?? null,
      mergedByLogin: live?.mergedByLogin ?? null,
      mergedAt: live?.mergedAt ?? null,
    };
  });
}
