"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import {
  Database,
  ExternalLink,
  FolderGit2,
  GitBranch,
  GitPullRequest,
  Globe,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Star,
} from "lucide-react";
import { GithubLogo } from "phosphor-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { statusBadge } from "@/features/dashboard/component/status-style";
import type { RepoSyncStatus } from "@/features/dashboard/lib/type";
import { gtihubInfiniteQuery } from "@/features/repo-sync/hooks/useRepo";
import { SyncButton } from "./SyncButton";
import { cn } from "@/lib/utils";

const syncBadgeTone: Record<
  RepoSyncStatus,
  "success" | "warning" | "danger" | "info"
> = {
  synced: "success",
  syncing: "info",
  pending: "warning",
  failed: "danger",
};

const languageDotColor: Record<string, string> = {
  TypeScript: "bg-blue-500",
  JavaScript: "bg-yellow-400",
  Python: "bg-sky-500",
  Go: "bg-cyan-500",
  Rust: "bg-orange-500",
  Java: "bg-amber-600",
  Kotlin: "bg-violet-500",
  Swift: "bg-orange-400",
  Ruby: "bg-rose-500",
  PHP: "bg-indigo-400",
  C: "bg-slate-500",
  "C++": "bg-pink-500",
  "C#": "bg-emerald-600",
  CSS: "bg-purple-500",
  HTML: "bg-orange-600",
  Shell: "bg-emerald-500",
};

function splitRepoName(fullName: string) {
  const slashIndex = fullName.indexOf("/");
  if (slashIndex === -1) {
    return { owner: "", name: fullName };
  }
  return {
    owner: fullName.slice(0, slashIndex),
    name: fullName.slice(slashIndex + 1),
  };
}

export default function RepoList() {
  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState<"all" | "public" | "private">(
    "all"
  );
  const [syncFilter, setSyncFilter] = useState<
    "all" | "synced" | "not_synced" | "syncing" | "failed"
  >("all");
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const {
    data,
    error,
    isLoading,
    isError,
    isRefetching,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    ...gtihubInfiniteQuery,
    refetchInterval: (query) => {
      const hasActiveSync = query.state.data?.pages.some((page) =>
        page.repos.some(
          (repo) =>
            repo.syncStatus === "pending" || repo.syncStatus === "syncing"
        )
      );
      return hasActiveSync ? 3000 : false;
    },
  });

  const allRepos = useMemo(
    () => data?.pages.flatMap((page) => page.repos) ?? [],
    [data]
  );

  const filteredRepos = useMemo(() => {
    const query = search.trim().toLowerCase();

    return allRepos
      .filter((repo) => {
        if (visibility !== "all" && repo.visibility !== visibility) {
          return false;
        }

        if (syncFilter === "synced" && repo.syncStatus !== "synced") {
          return false;
        }
        if (syncFilter === "not_synced" && repo.syncStatus) {
          return false;
        }
        if (
          syncFilter === "syncing" &&
          repo.syncStatus !== "pending" &&
          repo.syncStatus !== "syncing"
        ) {
          return false;
        }
        if (syncFilter === "failed" && repo.syncStatus !== "failed") {
          return false;
        }

        if (!query) return true;

        return (
          repo.fullName.toLowerCase().includes(query) ||
          (repo.language?.toLowerCase().includes(query) ?? false)
        );
      })
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  }, [allRepos, search, visibility, syncFilter]);

  const totalCount = data?.pages[0]?.totalCount ?? 0;
  const quota = data?.pages[0]?.quota;

  useEffect(() => {
    const node = loadMoreRef.current;

    if (!node || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          fetchNextPage();
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-14 w-72 animate-pulse rounded-lg bg-muted/50" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-44 animate-pulse rounded-xl border border-border/60 bg-muted/40"
            />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="border-red-500/30 bg-red-500/5">
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-red-600 dark:text-red-400">
              <RefreshCw className="size-5" />
            </div>
            <div>
              <h3 className="font-semibold text-red-700 dark:text-red-300">
                Unable to load repositories
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {error instanceof Error
                  ? error.message
                  : "Something went wrong."}
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            disabled={isRefetching}
            onClick={() => refetch()}
            className="w-fit gap-2"
          >
            {isRefetching ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <RefreshCw className="size-3.5" />
            )}
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (allRepos.length === 0) {
    return (
      <Card className="border-dashed bg-muted/20">
        <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-border/70 bg-background shadow-xs">
            <GithubLogo className="size-7 text-muted-foreground" />
          </div>

          <h3 className="text-lg font-semibold tracking-tight">
            No repositories yet
          </h3>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Your GitHub account doesn&apos;t have any repositories yet, or the
            GitHub App hasn&apos;t been granted access to any.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="sm"
              nativeButton={false}
              render={
                <a
                  href="https://github.com/new"
                  target="_blank"
                  rel="noreferrer"
                />
              }
              className="gap-1.5"
            >
              <Plus className="size-3.5" />
              Create repository on GitHub
              <ExternalLink className="size-3 opacity-80" />
            </Button>

            <Button
              size="sm"
              variant="outline"
              nativeButton={false}
              render={
                <a
                  href="https://github.com/settings/installations"
                  target="_blank"
                  rel="noreferrer"
                />
              }
              className="gap-1.5"
            >
              Manage app access
              <ExternalLink className="size-3 opacity-80" />
            </Button>

            <Button
              size="sm"
              variant="ghost"
              disabled={isRefetching}
              onClick={() => refetch()}
              className="gap-1.5"
            >
              {isRefetching ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <RefreshCw className="size-3.5" />
              )}
              {isRefetching ? "Checking..." : "Refresh"}
            </Button>
          </div>

          <div className="mt-8 w-full max-w-md rounded-xl border border-border/60 bg-background/70 p-4 text-left text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">Quick tip</p>
            <ul className="mt-1.5 list-inside list-disc space-y-1">
              <li>
                New GitHub account? Create a repository on GitHub, then click{" "}
                <strong className="text-foreground">Refresh</strong>.
              </li>
              <li>
                Already have repos? Open{" "}
                <strong className="text-foreground">Manage app access</strong>{" "}
                to grant this app permission.
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Usage Summary Bar */}
      {quota ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              label: "Repos",
              used: quota.syncedRepos,
              max: quota.maxRepos,
              remainingText:
                quota.syncedRepos >= quota.maxRepos
                  ? "Full — remove one to switch"
                  : `${quota.maxRepos - quota.syncedRepos} left`,
              icon: FolderGit2,
              bar: "bg-emerald-500",
              iconColor: "text-emerald-500",
            },
            {
              label: "Space",
              used: quota.chunksUsed,
              max: quota.maxChunks,
              remainingText:
                quota.chunksUsed >= quota.maxChunks
                  ? "Full — remove a repo"
                  : `${(quota.maxChunks - quota.chunksUsed).toLocaleString()} left`,
              icon: Database,
              bar: "bg-blue-500",
              iconColor: "text-blue-500",
            },
            {
              label: "Reviews",
              used: quota.reviewsThisMonth,
              max: quota.maxReviews,
              remainingText:
                quota.reviewsThisMonth >= quota.maxReviews
                  ? "Limit reached this month"
                  : `${quota.maxReviews - quota.reviewsThisMonth} left this month`,
              icon: GitPullRequest,
              bar: "bg-purple-500",
              iconColor: "text-purple-500",
            },
          ].map((item) => {
            const pct =
              item.max > 0
                ? Math.min(100, Math.round((item.used / item.max) * 100))
                : 0;
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="space-y-2 rounded-xl border border-border/70 bg-card p-3.5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                    <Icon className={cn("size-3.5", item.iconColor)} />
                    {item.label}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {item.used.toLocaleString()}
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      / {item.max.toLocaleString()}
                    </span>
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      pct >= 100
                        ? "bg-red-500"
                        : pct >= 80
                          ? "bg-amber-500"
                          : item.bar
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p
                  className={cn(
                    "text-[11px] tabular-nums",
                    pct >= 100
                      ? "font-medium text-red-600 dark:text-red-400"
                      : "text-muted-foreground"
                  )}
                >
                  {item.remainingText}
                </p>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search repositories..."
              className="h-9 border-border/70 bg-background pl-9 shadow-xs focus-visible:border-blue-500/50 focus-visible:ring-blue-500/20"
            />
          </div>

          <Select
            value={syncFilter}
            onValueChange={(value) => {
              if (
                value === "all" ||
                value === "synced" ||
                value === "not_synced" ||
                value === "syncing" ||
                value === "failed"
              ) {
                setSyncFilter(value);
              }
            }}
          >
            <SelectTrigger className="h-9 w-full border-border/70 bg-background shadow-xs sm:w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="synced">
                Synced{quota ? ` (${quota.syncedRepos})` : ""}
              </SelectItem>
              <SelectItem value="not_synced">Not synced</SelectItem>
              <SelectItem value="syncing">Syncing</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={visibility}
            onValueChange={(value) => {
              if (
                value === "all" ||
                value === "public" ||
                value === "private"
              ) {
                setVisibility(value);
              }
            }}
          >
            <SelectTrigger className="h-9 w-full border-border/70 bg-background shadow-xs sm:w-36">
              <SelectValue placeholder="Visibility" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="all">All repos</SelectItem>
              <SelectItem value="public">Public</SelectItem>
              <SelectItem value="private">Private</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <p className="text-xs text-muted-foreground tabular-nums">
          Only synced repos get AI PR reviews · Showing{" "}
          <span className="font-semibold text-foreground">
            {filteredRepos.length}
          </span>{" "}
          of {totalCount}
        </p>
      </div>

      {/* Repository Grid */}
      {filteredRepos.length === 0 ? (
        <Card className="border-dashed bg-muted/20">
          <CardContent className="flex flex-col items-center py-12 text-center">
            <Search className="mb-3 size-7 text-muted-foreground" />
            <p className="font-medium">No matching repositories</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a different search or filter.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setSearch("");
                setVisibility("all");
                setSyncFilter("all");
              }}
            >
              Clear filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredRepos.map((repo) => {
            const { owner, name } = splitRepoName(repo.fullName);
            const dotColor = repo.language
              ? languageDotColor[repo.language] ?? "bg-zinc-400"
              : null;
            const repoUrl = `https://github.com/${repo.fullName}`;
            const branchUrl = `${repoUrl}/tree/${encodeURIComponent(repo.defaultBranch)}`;

            return (
              <Card
                key={repo.id}
                className="group relative flex flex-col justify-between overflow-hidden border-border/70 bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-500/40 hover:shadow-md hover:shadow-blue-500/5"
              >
                <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-blue-500/0 via-blue-500/60 to-cyan-400/0 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

                <CardHeader className="space-y-3 pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <a
                        href={repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${repo.fullName} on GitHub`}
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/40 transition-colors hover:border-blue-500/40 hover:bg-blue-500/10 hover:text-blue-600 group-hover:border-blue-500/30 group-hover:bg-blue-500/10 group-hover:text-blue-600 dark:group-hover:text-blue-400"
                      >
                        <GithubLogo className="size-4.5" />
                      </a>

                      <div className="min-w-0">
                        <CardTitle className="min-w-0 whitespace-normal break-words text-sm leading-5">
                          <a
                            href={repoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex flex-wrap items-center gap-1 transition-colors hover:text-blue-600 hover:underline dark:hover:text-blue-400"
                          >
                            <span>
                              {owner ? (
                                <span className="font-normal text-muted-foreground">
                                  {owner}/
                                </span>
                              ) : null}
                              <span className="font-semibold text-foreground">
                                {name}
                              </span>
                            </span>
                            <ExternalLink className="size-3 shrink-0 text-muted-foreground opacity-60 transition-opacity group-hover:opacity-100" />
                          </a>
                        </CardTitle>

                        <div className="mt-1.5 flex items-center gap-2">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize",
                              repo.visibility === "private"
                                ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            )}
                          >
                            {repo.visibility === "private" ? (
                              <Lock className="size-2.5" />
                            ) : (
                              <Globe className="size-2.5" />
                            )}
                            {repo.visibility}
                          </span>
                        </div>
                      </div>
                    </div>

                    {repo.syncStatus ? (
                      <span
                        className={cn(
                          statusBadge(syncBadgeTone[repo.syncStatus]),
                          "shrink-0"
                        )}
                      >
                        {repo.syncStatus}
                      </span>
                    ) : null}
                  </div>
                </CardHeader>

                <CardContent className="flex flex-col gap-3 pt-0">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-border/50 py-2.5 text-xs text-muted-foreground">
                    <a
                      href={branchUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 transition-colors hover:text-blue-600 hover:underline dark:hover:text-blue-400"
                    >
                      <GitBranch className="size-3.5 text-blue-500/80" />
                      <span className="max-w-28 truncate font-medium text-foreground/80">
                        {repo.defaultBranch}
                      </span>
                    </a>

                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Star
                        className={cn(
                          "size-3.5",
                          repo.stars > 0
                            ? "fill-amber-400/20 text-amber-500"
                            : "text-muted-foreground/70"
                        )}
                      />
                      {repo.stars}
                    </span>

                    {repo.language && dotColor ? (
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <span
                          className={cn(
                            "size-2 shrink-0 rounded-full",
                            dotColor
                          )}
                        />
                        <span className="truncate">{repo.language}</span>
                      </span>
                    ) : null}

                    {repo.syncStatus === "synced" && repo.chunkCount ? (
                      <div className="w-full space-y-1 pt-1">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                          <span className="inline-flex items-center gap-1 font-medium text-blue-700 dark:text-blue-300">
                            <Database className="size-3" />
                            Uses {repo.chunkCount.toLocaleString()}
                          </span>
                          {quota ? (
                            <span>
                              {Math.max(
                                0,
                                quota.maxChunks - quota.chunksUsed
                              ).toLocaleString()}{" "}
                              left overall
                            </span>
                          ) : null}
                        </div>
                        {quota && quota.maxChunks > 0 ? (
                          <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-blue-500/80 transition-all"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.round(
                                    (repo.chunkCount / quota.maxChunks) * 100
                                  )
                                )}%`,
                              }}
                            />
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[11px] text-muted-foreground">
                      Updated{" "}
                      {formatDistanceToNow(new Date(repo.updatedAt), {
                        addSuffix: true,
                      })}
                    </span>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        nativeButton={false}
                        render={
                          <a
                            href={repoUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open ${repo.fullName} on GitHub`}
                          />
                        }
                        className="size-7 text-muted-foreground hover:text-blue-600 dark:hover:text-blue-400"
                      >
                        <ExternalLink className="size-3.5" />
                      </Button>

                      <SyncButton
                        repoFullName={repo.fullName}
                        branch={repo.defaultBranch}
                        status={repo.syncStatus}
                        chunkCount={repo.chunkCount}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {hasNextPage ? (
        <div ref={loadMoreRef} className="flex justify-center py-4">
          <Button
            variant="outline"
            size="sm"
            disabled={isFetchingNextPage}
            onClick={() => fetchNextPage()}
            className="gap-2 border-border/70 hover:border-blue-500/40 hover:bg-blue-500/5"
          >
            {isFetchingNextPage ? (
              <>
                <Loader2 className="size-4 animate-spin text-blue-500" />
                Loading repositories...
              </>
            ) : (
              "Load more repositories"
            )}
          </Button>
        </div>
      ) : (
        <p className="py-3 text-center text-xs text-muted-foreground">
          You&apos;ve reached the end of your repositories.
        </p>
      )}
    </div>
  );
}
