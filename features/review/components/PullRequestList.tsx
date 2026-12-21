"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  GitCommitHorizontal,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Search,
  Sparkles,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { statusBadge } from "@/features/dashboard/component/status-style";
import { cn } from "@/lib/utils";
import { updatePullRequestState } from "../action/pull-request";
import { parseReviewComment, type ParsedReview } from "../lib/parse-review";
import type {
  PullRequestHistoryItem,
  PullRequestState,
} from "../server/pull-requests";

type Props = {
  pullRequests: PullRequestHistoryItem[];
};

function getStatusTone(
  status: string
): "success" | "warning" | "danger" | "info" | "neutral" {
  const normalized = status.toLowerCase();
  if (normalized === "reviewed") return "success";
  if (normalized === "processing") return "info";
  if (normalized === "pending") return "warning";
  if (normalized === "failed") return "danger";
  return "neutral";
}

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

function getMergeNotice(pr: PullRequestHistoryItem) {
  if (pr.prState !== "merged" || pr.reviewComment) {
    return null;
  }

  const isSelfMerged =
    Boolean(pr.mergedByLogin) &&
    Boolean(pr.authorLogin) &&
    pr.mergedByLogin?.toLowerCase() === pr.authorLogin?.toLowerCase();

  const normalizedStatus = pr.status.toLowerCase();
  const suffix =
    normalizedStatus === "processing" || normalizedStatus === "pending"
      ? "before the AI review finished."
      : "without an AI review.";

  if (isSelfMerged) {
    return `Self-merged by @${pr.mergedByLogin} ${suffix}`;
  }

  if (pr.mergedByLogin) {
    return `Merged by @${pr.mergedByLogin} ${suffix}`;
  }

  return `Merged ${suffix}`;
}

function renderFormattedLine(line: string, index: number) {
  const trimmed = line.trim();
  if (!trimmed) {
    return <div key={index} className="h-2" />;
  }

  const isBullet = /^[-*]\s+/.test(trimmed);
  const text = isBullet ? trimmed.replace(/^[-*]\s+/, "") : trimmed;

  // Safely render **bold** and `inline code` without dangerouslySetInnerHTML
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  const nodes = tokens.map((token, tokenIndex) => {
    if (token.startsWith("**") && token.endsWith("**")) {
      return (
        <strong key={tokenIndex} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("`") && token.endsWith("`")) {
      return (
        <code
          key={tokenIndex}
          className="rounded border border-border/60 bg-background/80 px-1 py-0.5 font-mono text-[12px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <span key={tokenIndex}>{token}</span>;
  });

  if (isBullet) {
    return (
      <div key={index} className="flex items-start gap-2 pl-1">
        <span className="mt-2 size-1.5 shrink-0 rounded-full bg-current opacity-60" />
        <p className="min-w-0 flex-1 break-words leading-relaxed">{nodes}</p>
      </div>
    );
  }

  return (
    <p key={index} className="break-words leading-relaxed">
      {nodes}
    </p>
  );
}

function ReviewSectionCard({
  variant,
  title,
  content,
}: {
  variant: "issues" | "suggestions" | "good";
  title: string;
  content: string;
}) {
  const styles = {
    issues: {
      wrapper:
        "border-red-500/35 bg-red-500/10 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-100",
      header: "text-red-700 dark:text-red-300 border-red-500/20",
      icon: AlertOctagon,
    },
    suggestions: {
      wrapper:
        "border-amber-500/35 bg-amber-500/10 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100",
      header: "text-amber-800 dark:text-amber-300 border-amber-500/20",
      icon: AlertTriangle,
    },
    good: {
      wrapper:
        "border-emerald-500/35 bg-emerald-500/10 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100",
      header: "text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
      icon: CheckCircle2,
    },
  }[variant];

  const Icon = styles.icon;

  return (
    <div className={cn("rounded-xl border p-4", styles.wrapper)}>
      <div
        className={cn(
          "mb-2.5 flex items-center gap-2 border-b pb-2 text-xs font-semibold uppercase tracking-wide",
          styles.header
        )}
      >
        <Icon className="size-4 shrink-0" />
        {title}
      </div>

      <div className="space-y-1.5 text-sm">
        {content.split("\n").map((line, index) => renderFormattedLine(line, index))}
      </div>
    </div>
  );
}

function ReviewBreakdown({ review }: { review: ParsedReview }) {
  const hasStructuredSections =
    review.hasIssues || review.hasSuggestions || review.hasGood;

  return (
    <div className="space-y-4">
      {review.summary ? (
        <div
          className={cn(
            "rounded-xl border p-4 text-sm",
            review.isClean
              ? "border-emerald-500/35 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent text-emerald-950 dark:text-emerald-100"
              : "border-border/70 bg-muted/30 text-foreground"
          )}
        >
          {review.isClean ? (
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              <Sparkles className="size-3" />
              Great code — no issues found
            </div>
          ) : null}
          <div className="space-y-1.5">
            {review.summary
              .split("\n")
              .map((line, index) => renderFormattedLine(line, index))}
          </div>
        </div>
      ) : null}

      {review.hasIssues ? (
        <ReviewSectionCard
          variant="issues"
          title="Critical & Issues"
          content={review.issues}
        />
      ) : null}

      {review.hasSuggestions ? (
        <ReviewSectionCard
          variant="suggestions"
          title="Suggestions"
          content={review.suggestions}
        />
      ) : null}

      {review.hasGood ? (
        <ReviewSectionCard
          variant="good"
          title="What looks good"
          content={review.good}
        />
      ) : null}

      {!hasStructuredSections && !review.summary ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-4 text-sm">
          {review.raw
            .split("\n")
            .map((line, index) => renderFormattedLine(line, index))}
        </div>
      ) : null}
    </div>
  );
}

export function PullRequestList({ pullRequests }: Props) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();
  const [search, setSearch] = useState("");
  const [selectedRepo, setSelectedRepo] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedState, setSelectedState] = useState("all");
  const [activePr, setActivePr] = useState<PullRequestHistoryItem | null>(null);
  const [updatingPrId, setUpdatingPrId] = useState<string | null>(null);
  const [localStates, setLocalStates] = useState<
    Record<string, PullRequestState>
  >({});
  const [deletedBranchIds, setDeletedBranchIds] = useState<
    Record<string, boolean>
  >({});

  const effectivePrs = useMemo(
    () =>
      pullRequests.map((pr) =>
        pr.id in localStates ? { ...pr, prState: localStates[pr.id] } : pr
      ),
    [pullRequests, localStates]
  );

  // Auto-refresh on tab focus and every 5s while any PR is still reviewing (no hard reload needed)
  useEffect(() => {
    const hasActiveReview = effectivePrs.some(
      (pr) =>
        pr.prState !== "merged" &&
        (pr.status.toLowerCase() === "pending" ||
          pr.status.toLowerCase() === "processing")
    );

    const handleFocus = () => {
      startRefresh(() => {
        router.refresh();
      });
    };

    window.addEventListener("focus", handleFocus);

    const intervalId = hasActiveReview
      ? window.setInterval(() => {
          startRefresh(() => {
            router.refresh();
          });
        }, 5000)
      : undefined;

    return () => {
      window.removeEventListener("focus", handleFocus);
      if (intervalId) {
        window.clearInterval(intervalId);
      }
    };
  }, [effectivePrs, router]);

  async function handleTogglePrState(
    pr: PullRequestHistoryItem,
    nextState: "open" | "closed"
  ) {
    setUpdatingPrId(pr.id);
    try {
      const result = await updatePullRequestState(
        pr.repoFullName,
        pr.prNumber,
        nextState
      );

      if (!result.ok) {
        if (result.code === "branch_deleted") {
          setDeletedBranchIds((prev) => ({ ...prev, [pr.id]: true }));
          toast.add({
            type: "warning",
            title: "Branch deleted",
            description: result.error,
          });
          return;
        }

        toast.add({
          type: "error",
          title: `Could not ${nextState === "closed" ? "close" : "reopen"} PR`,
          description: result.error,
        });
        return;
      }

      setLocalStates((prev) => ({ ...prev, [pr.id]: result.state }));
      toast.add({
        type: "success",
        title: result.state === "closed" ? "PR closed" : "PR reopened",
        description: `${pr.repoFullName} #${pr.prNumber} is now ${result.state} on GitHub.`,
      });
    } catch {
      toast.add({
        type: "error",
        title: `Could not ${nextState === "closed" ? "close" : "reopen"} PR`,
        description: "Something went wrong while updating the pull request.",
      });
    } finally {
      setUpdatingPrId(null);
    }
  }

  const parsedById = useMemo(() => {
    const map = new Map<string, ParsedReview | null>();
    for (const pr of pullRequests) {
      map.set(pr.id, parseReviewComment(pr.reviewComment));
    }
    return map;
  }, [pullRequests]);

  const repoNames = useMemo(() => {
    return Array.from(new Set(pullRequests.map((pr) => pr.repoFullName))).sort();
  }, [pullRequests]);

  const reviewedCount = useMemo(
    () =>
      pullRequests.filter((pr) => pr.status.toLowerCase() === "reviewed").length,
    [pullRequests]
  );

  const mergedCount = useMemo(
    () => effectivePrs.filter((pr) => pr.prState === "merged").length,
    [effectivePrs]
  );

  const issuesCount = useMemo(
    () =>
      effectivePrs.filter((pr) => parsedById.get(pr.id)?.hasIssues).length,
    [effectivePrs, parsedById]
  );

  const filteredPrs = useMemo(() => {
    const query = search.trim().toLowerCase();

    return effectivePrs.filter((pr) => {
      if (selectedRepo !== "all" && pr.repoFullName !== selectedRepo) {
        return false;
      }

      if (
        selectedStatus !== "all" &&
        pr.status.toLowerCase() !== selectedStatus
      ) {
        return false;
      }

      if (selectedState !== "all" && pr.prState !== selectedState) {
        return false;
      }

      if (!query) return true;

      return (
        pr.title.toLowerCase().includes(query) ||
        pr.repoFullName.toLowerCase().includes(query) ||
        `#${pr.prNumber}`.includes(query) ||
        String(pr.prNumber).includes(query) ||
        (pr.authorLogin?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [effectivePrs, search, selectedRepo, selectedStatus, selectedState]);

  const groupedByRepo = useMemo(() => {
    const groups = new Map<string, PullRequestHistoryItem[]>();

    for (const pr of filteredPrs) {
      const existing = groups.get(pr.repoFullName);
      if (existing) {
        existing.push(pr);
      } else {
        groups.set(pr.repoFullName, [pr]);
      }
    }

    return Array.from(groups.entries());
  }, [filteredPrs]);

  const activeReview = activePr ? parsedById.get(activePr.id) ?? null : null;

  if (pullRequests.length === 0) {
    return (
      <Card className="border-dashed bg-muted/20">
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-4 rounded-2xl border bg-background p-4 shadow-xs">
            <GitPullRequest className="size-8 text-muted-foreground" />
          </div>
          <h3 className="text-base font-semibold">No pull requests yet</h3>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Open or update a pull request on a connected repository to see its
            AI review history here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border/60 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Pull request history
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Track merges, AI suggestions, critical issues, and clean code across
            each repository.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-700 tabular-nums dark:text-blue-300">
            <GitPullRequest className="size-3.5" />
            {pullRequests.length} total
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 tabular-nums dark:text-emerald-300">
            <CheckCircle2 className="size-3.5" />
            {reviewedCount} reviewed
          </div>
          {mergedCount > 0 ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/25 bg-purple-500/10 px-3 py-1 text-xs font-medium text-purple-700 tabular-nums dark:text-purple-300">
              <GitMerge className="size-3.5" />
              {mergedCount} merged
            </div>
          ) : null}
          {issuesCount > 0 ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1 text-xs font-medium text-red-700 tabular-nums dark:text-red-300">
              <AlertOctagon className="size-3.5" />
              {issuesCount} with issues
            </div>
          ) : null}
          <Button
            size="sm"
            variant="outline"
            disabled={isRefreshing}
            onClick={() =>
              startRefresh(() => {
                router.refresh();
              })
            }
            className="h-7 gap-1.5 px-2.5 text-xs"
          >
            <RefreshCw
              className={cn("size-3", isRefreshing && "animate-spin")}
            />
            {isRefreshing ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search PR title, #, or author..."
              className="h-9 border-border/70 bg-background pl-9 shadow-xs focus-visible:border-blue-500/50 focus-visible:ring-blue-500/20"
            />
          </div>

          <Select
            value={selectedRepo}
            onValueChange={(value) => {
              if (typeof value === "string") setSelectedRepo(value);
            }}
          >
            <SelectTrigger className="h-9 w-full border-border/70 bg-background shadow-xs sm:w-52">
              <SelectValue placeholder="All repositories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All repositories</SelectItem>
              {repoNames.map((repoName) => (
                <SelectItem key={repoName} value={repoName}>
                  {repoName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={selectedState}
            onValueChange={(value) => {
              if (typeof value === "string") setSelectedState(value);
            }}
          >
            <SelectTrigger className="h-9 w-full border-border/70 bg-background shadow-xs sm:w-36">
              <SelectValue placeholder="All states" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All states</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="merged">Merged</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={selectedStatus}
            onValueChange={(value) => {
              if (typeof value === "string") setSelectedStatus(value);
            }}
          >
            <SelectTrigger className="h-9 w-full border-border/70 bg-background shadow-xs sm:w-36">
              <SelectValue placeholder="All reviews" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All reviews</SelectItem>
              <SelectItem value="reviewed">Reviewed</SelectItem>
              <SelectItem value="processing">Processing</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <p className="text-xs text-muted-foreground tabular-nums">
          Showing{" "}
          <span className="font-semibold text-foreground">
            {filteredPrs.length}
          </span>{" "}
          of {pullRequests.length} PRs across {groupedByRepo.length}{" "}
          {groupedByRepo.length === 1 ? "repo" : "repos"}
        </p>
      </div>

      {/* Grouped PR Lists */}
      {groupedByRepo.length === 0 ? (
        <Card className="border-dashed bg-muted/20">
          <CardContent className="flex flex-col items-center py-12 text-center">
            <Search className="mb-3 size-7 text-muted-foreground" />
            <p className="font-medium">No matching pull requests</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try changing your search query or filters.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setSearch("");
                setSelectedRepo("all");
                setSelectedStatus("all");
                setSelectedState("all");
              }}
            >
              Clear filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {groupedByRepo.map(([repoFullName, prs]) => {
            const { owner, name } = splitRepoName(repoFullName);

            return (
              <Card
                key={repoFullName}
                className="overflow-hidden border-border/70"
              >
                <CardHeader className="border-b border-border/60 bg-muted/20 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <CardTitle className="min-w-0 truncate text-sm">
                      {owner ? (
                        <span className="font-normal text-muted-foreground">
                          {owner}/
                        </span>
                      ) : null}
                      <span className="font-semibold">{name}</span>
                    </CardTitle>

                    <span className="shrink-0 rounded-full border border-border/70 bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                      {prs.length} {prs.length === 1 ? "PR" : "PRs"}
                    </span>
                  </div>
                </CardHeader>

                <CardContent className="divide-y divide-border/50 p-0">
                  {prs.map((pr) => {
                    const githubUrl = `https://github.com/${pr.repoFullName}/pull/${pr.prNumber}`;
                    const review = parsedById.get(pr.id) ?? null;
                    const mergeNotice = getMergeNotice(pr);

                    return (
                      <div
                        key={pr.id}
                        className={cn(
                          "flex flex-col gap-3 p-4 transition-colors hover:bg-muted/20 sm:flex-row sm:items-start sm:justify-between",
                          review?.hasIssues && "border-l-2 border-l-red-500",
                          !review?.hasIssues &&
                            review?.hasSuggestions &&
                            "border-l-2 border-l-amber-500",
                          review?.isClean && "border-l-2 border-l-emerald-500"
                        )}
                      >
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium text-blue-600 tabular-nums dark:text-blue-400">
                              #{pr.prNumber}
                            </span>
                            <p className="min-w-0 break-words text-sm font-medium text-foreground">
                              {pr.title}
                            </p>

                            {pr.prState === "merged" ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-purple-500/35 bg-purple-500/10 px-2 py-0.5 text-[11px] font-medium text-purple-700 dark:text-purple-300">
                                <GitMerge className="size-3" />
                                Merged
                              </span>
                            ) : pr.prState === "closed" ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                <GitPullRequestClosed className="size-3" />
                                Closed
                              </span>
                            ) : null}

                            {pr.prState === "merged" &&
                            !pr.reviewComment &&
                            (pr.status.toLowerCase() === "processing" ||
                              pr.status.toLowerCase() === "pending") ? (
                              <span
                                className={cn(
                                  statusBadge("neutral"),
                                  "shrink-0"
                                )}
                              >
                                Not reviewed
                              </span>
                            ) : (
                              <span
                                className={cn(
                                  statusBadge(getStatusTone(pr.status)),
                                  "shrink-0"
                                )}
                              >
                                {pr.status}
                              </span>
                            )}
                          </div>

                          {/* AI Review highlight pills */}
                          {review ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {review.hasIssues ? (
                                <span className="inline-flex items-center gap-1 rounded-md border border-red-500/35 bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold text-red-700 dark:text-red-300">
                                  <AlertOctagon className="size-3" />
                                  Issues / Critical found
                                </span>
                              ) : null}
                              {review.hasSuggestions ? (
                                <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                                  <AlertTriangle className="size-3" />
                                  Has suggestions
                                </span>
                              ) : null}
                              {review.isClean ? (
                                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                                  <Sparkles className="size-3" />
                                  Clean code
                                </span>
                              ) : review.hasGood ? (
                                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                                  <CheckCircle2 className="size-3" />
                                  Good code highlights
                                </span>
                              ) : null}
                            </div>
                          ) : null}

                          {/* Merged without AI review notice */}
                          {mergeNotice ? (
                            <div className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/25 bg-purple-500/10 px-2.5 py-1 text-xs text-purple-800 dark:text-purple-200">
                              <GitMerge className="size-3.5 shrink-0" />
                              <span>{mergeNotice}</span>
                            </div>
                          ) : null}

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            {pr.authorLogin ? (
                              <span className="inline-flex items-center gap-1">
                                <User className="size-3" />
                                {pr.authorLogin}
                              </span>
                            ) : null}
                            {pr.prState === "merged" && pr.mergedByLogin ? (
                              <span className="inline-flex items-center gap-1 text-purple-700 dark:text-purple-300">
                                <GitMerge className="size-3" />
                                Merged by @{pr.mergedByLogin}
                              </span>
                            ) : null}
                            <span className="inline-flex items-center gap-1">
                              <GitBranch className="size-3 text-blue-500/80" />
                              {pr.baseBranch}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                              <GitCommitHorizontal className="size-3" />
                              {pr.headSha.slice(0, 7)}
                            </span>
                            <span>
                              {pr.mergedAt
                                ? `Merged ${formatDistanceToNow(
                                    new Date(pr.mergedAt),
                                    { addSuffix: true }
                                  )}`
                                : pr.reviewAt
                                  ? `Reviewed ${formatDistanceToNow(
                                      new Date(pr.reviewAt),
                                      { addSuffix: true }
                                    )}`
                                  : `Updated ${formatDistanceToNow(
                                      new Date(pr.updatedAt),
                                      { addSuffix: true }
                                    )}`}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {pr.prState === "open" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={updatingPrId === pr.id}
                              onClick={() => handleTogglePrState(pr, "closed")}
                              className="h-8 gap-1.5 border-red-500/35 bg-red-500/10 text-xs text-red-700 hover:bg-red-500/20 dark:text-red-300"
                            >
                              {updatingPrId === pr.id ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <GitPullRequestClosed className="size-3.5" />
                              )}
                              Close PR
                            </Button>
                          ) : pr.prState === "closed" ? (
                            deletedBranchIds[pr.id] ? (
                              <span
                                className={cn(
                                  statusBadge("warning"),
                                  "h-8 px-2.5"
                                )}
                              >
                                Branch deleted
                              </span>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={updatingPrId === pr.id}
                                onClick={() => handleTogglePrState(pr, "open")}
                                className="h-8 gap-1.5 border-emerald-500/35 bg-emerald-500/10 text-xs text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                              >
                                {updatingPrId === pr.id ? (
                                  <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                  <GitPullRequest className="size-3.5" />
                                )}
                                Reopen PR
                              </Button>
                            )
                          ) : null}

                          {pr.reviewComment ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setActivePr(pr)}
                              className={cn(
                                "h-8 gap-1.5 border-border/70 text-xs",
                                review?.hasIssues
                                  ? "border-red-500/40 bg-red-500/10 text-red-700 hover:bg-red-500/20 dark:text-red-300"
                                  : review?.hasSuggestions
                                    ? "border-amber-500/40 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                                    : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                              )}
                            >
                              <MessageSquareText className="size-3.5" />
                              {pr.prState === "merged"
                                ? "View AI feedback"
                                : "View review"}
                            </Button>
                          ) : null}

                          <Button
                            size="icon-sm"
                            variant="ghost"
                            nativeButton={false}
                            render={
                              <a
                                href={githubUrl}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Open PR #${pr.prNumber} on GitHub`}
                              />
                            }
                          >
                            <ExternalLink className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Review Comment Dialog */}
      <Dialog
        open={activePr !== null}
        onOpenChange={(open) => {
          if (!open) setActivePr(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          {activePr ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-8">
                  <span className="text-xs font-medium text-blue-600 tabular-nums dark:text-blue-400">
                    {activePr.repoFullName} #{activePr.prNumber}
                  </span>
                  {activePr.prState === "merged" ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-purple-500/35 bg-purple-500/10 px-2 py-0.5 text-[11px] font-medium text-purple-700 dark:text-purple-300">
                      <GitMerge className="size-3" />
                      Merged
                      {activePr.mergedByLogin
                        ? ` by @${activePr.mergedByLogin}`
                        : ""}
                    </span>
                  ) : null}
                  <span className={statusBadge(getStatusTone(activePr.status))}>
                    {activePr.status}
                  </span>
                </div>
                <DialogTitle className="text-base">{activePr.title}</DialogTitle>
                <DialogDescription className="flex flex-wrap items-center gap-3 text-xs">
                  {activePr.authorLogin ? (
                    <span>by @{activePr.authorLogin}</span>
                  ) : null}
                  <span>branch: {activePr.baseBranch}</span>
                  {activePr.reviewAt ? (
                    <span>
                      reviewed{" "}
                      {formatDistanceToNow(new Date(activePr.reviewAt), {
                        addSuffix: true,
                      })}
                    </span>
                  ) : null}
                </DialogDescription>
              </DialogHeader>

              {activeReview ? <ReviewBreakdown review={activeReview} /> : null}

              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  nativeButton={false}
                  render={
                    <a
                      href={`https://github.com/${activePr.repoFullName}/pull/${activePr.prNumber}`}
                      target="_blank"
                      rel="noreferrer"
                    />
                  }
                >
                  Open on GitHub
                  <ExternalLink className="size-3.5" />
                </Button>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
