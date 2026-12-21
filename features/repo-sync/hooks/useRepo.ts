import { DashboardRepo } from "@/features/dashboard/lib/type";
import { infiniteQueryOptions } from "@tanstack/react-query";
import type { VectorQuotaSummary } from "../server/quota";

type GithubRepoPage = {
    repos: DashboardRepo[];
    totalCount: number;
    page: number;
    hasMore: boolean;
    quota?: VectorQuotaSummary;
};

export const githubRepoKeys = {
    all: ["github", "repos"] as const,
};
const repo_stale_time = 10 * 60 * 1000;

export const gtihubInfiniteQuery = infiniteQueryOptions({
    queryKey: [...githubRepoKeys.all, "list"],
    queryFn: async ({ pageParam }): Promise<GithubRepoPage> => {
        const response = await fetch(`/api/github/repo?page=${pageParam}`);
        if (!response.ok) {
            throw new Error("failed to load repos");
        }
        return response.json();
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
        if (lastPage.hasMore) {
            return lastPage.page + 1;
        }
    },
    staleTime: repo_stale_time,
});