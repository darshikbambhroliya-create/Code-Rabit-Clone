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

const MAX_GITHUB_LOOKUPS = 30;
const GITHUB_LOOKUP_TIMEOUT_MS = 3000;

async function fetchGithubPrStates(
  installationId: number,
  rows: Array<{ id: string; repoFullName: string; prNumber: number }>
) {
  const result = new Map<
    string,
    {
      prState: PullRequestState;
      mergedByLogin: string | null;
      mergedAt: string | null;
    }
  >();

  if (rows.length === 0) {
    return result;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const fetchAll = (async () => {
      const app = getGithubApp();
      const octokit = await app.getInstallationOctokit(installationId);

      const targets = rows.slice(0, MAX_GITHUB_LOOKUPS);

      return Promise.allSettled(
        targets.map(async (row) => {
          const [owner, repo] = row.repoFullName.split("/");
          if (!owner || !repo) {
            return null;
          }

          const { data } = await octokit.request(
            "GET /repos/{owner}/{repo}/pulls/{pull_number}",
            { owner, repo, pull_number: row.prNumber }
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
    })();

    const settled = await Promise.race([
      fetchAll,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("GitHub PR status lookup timed out")),
          GITHUB_LOOKUP_TIMEOUT_MS
        );
      }),
    ]);

    for (const item of settled) {
      if (item.status === "fulfilled" && item.value) {
        result.set(item.value.id, {
          prState: item.value.prState,
          mergedByLogin: item.value.mergedByLogin,
          mergedAt: item.value.mergedAt,
        });
      }
    }
  } catch (error) {
    console.error("Failed to fetch live GitHub PR merge statuses:", error);
  } finally {
    if (timer) clearTimeout(timer);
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

  const liveStates = await fetchGithubPrStates(installationId, rows);

  return rows.map((row) => {
    const live = liveStates.get(row.id);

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
