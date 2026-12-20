import { inngest } from "@/app/inngest/client";
import { getGithubApp } from "@/features/github/utils/github-app";
import { prisma } from "@/utils/db";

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
    select: { id: true, installationId: true },
  });

  if (!repoSync || repoSync.installationId !== installationId) {
    return;
  }

  await inngest.send({
    name: "repo/sync.cancelled",
    data: { repoSyncId: repoSync.id },
  });

  await prisma.repoSync.update({
    where: { id: repoSync.id },
    data: { status: "failed" },
  });
}