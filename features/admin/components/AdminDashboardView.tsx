"use client";

import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  FolderGit2,
  GitPullRequest,
  RefreshCw,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { HankoStamp, PagodaScene, SakuraCorner } from "@/components/japanese-art";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BackgroundBeams } from "@/components/ui/background-beams";
import { CardSpotlight } from "@/components/ui/card-spotlight";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FlipWords } from "@/components/ui/flip-words";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { statusBadge } from "@/features/dashboard/component/status-style";
import { cn } from "@/lib/utils";
import type { AdminActivityKind, AdminMetrics } from "../server/metrics";

type FilterMode = "all" | "github" | "byok";
type SortMode = "newest" | "prs" | "repos";

function getActivityMeta(kind: AdminActivityKind) {
  switch (kind) {
    case "user_registered":
      return { icon: UserPlus, color: "text-primary bg-primary/10" };
    case "sync_completed":
      return { icon: CheckCircle2, color: "text-emerald-600 bg-emerald-500/10 dark:text-emerald-400" };
    case "sync_failed":
      return { icon: XCircle, color: "text-red-600 bg-red-500/10 dark:text-red-400" };
    case "pr_reviewed":
      return { icon: GitPullRequest, color: "text-emerald-600 bg-emerald-500/10 dark:text-emerald-400" };
    case "pr_failed":
      return { icon: AlertTriangle, color: "text-red-600 bg-red-500/10 dark:text-red-400" };
    case "sync_running":
      return { icon: RefreshCw, color: "text-indigo-600 bg-indigo-500/10 dark:text-indigo-400" };
    case "pr_pending":
      return { icon: GitPullRequest, color: "text-amber-600 bg-amber-500/10 dark:text-amber-400" };
  }
}

function getStatusTone(
  status: string
): "success" | "warning" | "danger" | "info" | "neutral" {
  const lower = status.toLowerCase();
  if (lower === "synced" || lower === "reviewed") return "success";
  if (lower === "syncing" || lower === "processing") return "info";
  if (lower === "pending") return "warning";
  if (lower === "failed") return "danger";
  return "neutral";
}

function getInitials(name: string, email: string) {
  const source = name.trim() || email || "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AdminDashboardView({ metrics }: { metrics: AdminMetrics }) {
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [sortMode, setSortMode] = useState<SortMode>("newest");

  const maxDaily = Math.max(
    1,
    ...metrics.dailyActivity.map((d) => Math.max(d.prs, d.signups))
  );

  const funnelSteps = [
    { label: "Signed up", value: metrics.totalUsers },
    { label: "GitHub connected", value: metrics.connectedGithubUsers },
    { label: "Added BYOK key", value: metrics.byokUsers },
    { label: "Synced a repo", value: metrics.usersWithSyncedRepo },
    { label: "Got first review", value: metrics.usersWithReview },
  ];

  const maxProviderCount = Math.max(
    1,
    ...metrics.providerStats.map((item) => item.count)
  );

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return metrics.users
      .filter((user) => {
        if (filterMode === "github" && !user.githubConnected) return false;
        if (filterMode === "byok" && !user.byokProvider) return false;
        if (!query) return true;
        return (
          user.name.toLowerCase().includes(query) ||
          user.email.toLowerCase().includes(query) ||
          (user.githubLogin?.toLowerCase().includes(query) ?? false) ||
          (user.byokModel?.toLowerCase().includes(query) ?? false)
        );
      })
      .sort((a, b) => {
        if (sortMode === "prs") return b.totalPrs - a.totalPrs;
        if (sortMode === "repos") return b.syncedRepos - a.syncedRepos;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [metrics.users, search, filterMode, sortMode]);

  return (
    <div className="space-y-4 pt-6 sm:space-y-5">
      {/* Owner Banner with Aceternity BackgroundBeams + FlipWords + Japanese Art */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="relative isolate overflow-hidden rounded-xl border border-border bg-card p-6 shadow-xs sm:p-7"
      >
        <BackgroundBeams className="opacity-55" />
        <SakuraCorner className="absolute top-0 right-0 -z-10 w-[135px] text-foreground/80" />
        <PagodaScene
          variant="enso"
          className="absolute right-12 -bottom-6 -z-10 w-[135px] text-foreground/25"
        />
        <div className="bg-seigaiha pointer-events-none absolute inset-x-0 bottom-0 -z-20 h-16 opacity-50 [mask-image:linear-gradient(to_top,#000_0%,transparent_100%)]" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <HankoStamp char="主" className="size-6 text-xs" />
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                <ShieldCheck className="size-3" />
                Owner only
              </span>
              <span
                className={statusBadge(
                  metrics.failureRate > 20
                    ? "danger"
                    : metrics.failureRate > 5
                      ? "warning"
                      : "success"
                )}
              >
                {metrics.failureRate}% failure rate
              </span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Admin Overview ·{" "}
              <FlipWords
                words={["users", "syncs", "reviews", "failures"]}
                duration={2600}
                className="px-0 text-primary"
              />
            </h2>
            <p className="max-w-xl text-sm text-muted-foreground">
              System overview — track user growth, repository syncs, and whether
              AI reviews succeeded or failed (never exposes user code or review
              content).
            </p>
          </div>
        </div>
      </motion.div>

      {/* Bento Row 1: 4 Aceternity CardSpotlight KPIs */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.08, ease: "easeOut" }}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <CardSpotlight className="h-full">
          <div className="flex h-full flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Total users
              </span>
              <Users className="size-4 text-primary" />
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">
              {metrics.totalUsers.toLocaleString()}
            </p>
            <p className="mt-3 text-xs text-muted-foreground tabular-nums">
              +{metrics.newUsers7d} in the last 7 days
            </p>
          </div>
        </CardSpotlight>

        <CardSpotlight className="h-full">
          <div className="flex h-full flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Connected repositories
              </span>
              <FolderGit2 className="size-4 text-emerald-500" />
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">
              {metrics.connectedRepos.toLocaleString()}
            </p>
            <p className="mt-3 text-xs text-muted-foreground tabular-nums">
              {metrics.connectedGithubUsers} GitHub accounts · {metrics.syncedRepos} synced
            </p>
          </div>
        </CardSpotlight>

        <CardSpotlight className="h-full">
          <div className="flex h-full flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Sync operations
              </span>
              <RefreshCw className="size-4 text-brand-gold" />
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">
              {metrics.syncOperations.toLocaleString()}
            </p>
            <p className="mt-3 text-xs text-muted-foreground tabular-nums">
              {metrics.syncingRepos} running · {metrics.failedRepos} failed
            </p>
          </div>
        </CardSpotlight>

        <CardSpotlight
          className={cn(
            "h-full",
            metrics.failedPrs + metrics.failedRepos > 0 && "border-amber-500/40"
          )}
        >
          <div className="flex h-full flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                PR reviews
              </span>
              <GitPullRequest className="size-4 text-primary" />
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">
              {metrics.reviewedPrs.toLocaleString()}
              <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                / {metrics.totalPrs.toLocaleString()}
              </span>
            </p>
            <p className="mt-3 text-xs text-muted-foreground tabular-nums">
              {metrics.failedPrs} failed reviews
            </p>
          </div>
        </CardSpotlight>
      </motion.div>

      {/* Bento Row 2: Recent Activity + PR Review Status (Privacy-Safe) */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
        <Card className="relative isolate overflow-hidden border-border bg-card shadow-xs">
          <div className="bg-seigaiha pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-14 opacity-40 [mask-image:linear-gradient(to_top,#000_0%,transparent_100%)]" />
          <CardHeader className="border-b border-border/60 bg-muted/20 py-4">
            <CardTitle className="text-sm font-semibold">
              Recent activity
            </CardTitle>
            <CardDescription className="text-xs">
              New signups, repository syncs, and AI review status events.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border/50 p-0">
            {metrics.recentActivity.length === 0 ? (
              <p className="px-6 py-10 text-center text-xs text-muted-foreground">
                No recent activity yet.
              </p>
            ) : (
              metrics.recentActivity.map((item) => {
                const meta = getActivityMeta(item.kind);
                const Icon = meta.icon;
                return (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 p-4"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={cn(
                          "mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg",
                          meta.color
                        )}
                      >
                        <Icon className="size-3.5" />
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate text-xs font-semibold">
                          {item.label}
                        </p>
                        <p
                          suppressHydrationWarning
                          className="truncate font-mono text-[11px] text-muted-foreground"
                        >
                          {item.subject} ·{" "}
                          {formatDistanceToNow(new Date(item.updatedAt), {
                            addSuffix: true,
                          })}
                        </p>
                        {item.reason ? (
                          <p className="line-clamp-2 text-[11px] text-red-700 dark:text-red-300">
                            Reason: {item.reason}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <span
                      className={cn(
                        statusBadge(getStatusTone(item.status)),
                        "shrink-0"
                      )}
                    >
                      {item.status}
                    </span>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-border bg-card shadow-xs">
          <CardHeader className="border-b border-border/60 bg-muted/20 py-4">
            <CardTitle className="text-sm font-semibold">
              PR review status
            </CardTitle>
            <CardDescription className="text-xs">
              Whether AI reviewed each PR or failed — never shows review text.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border/50 p-0">
            {metrics.prStatusFeed.length === 0 ? (
              <p className="px-6 py-10 text-center text-xs text-muted-foreground">
                No pull requests recorded yet.
              </p>
            ) : (
              metrics.prStatusFeed.map((pr) => (
                <div key={pr.id} className="space-y-1 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-mono text-xs font-medium">
                      {pr.repoFullName} #{pr.prNumber}
                    </p>
                    <span
                      className={cn(
                        statusBadge(getStatusTone(pr.status)),
                        "shrink-0"
                      )}
                    >
                      {pr.status === "reviewed" ? "AI reviewed" : pr.status}
                    </span>
                  </div>
                  <p
                    suppressHydrationWarning
                    className="text-[11px] text-muted-foreground"
                  >
                    Updated{" "}
                    {formatDistanceToNow(new Date(pr.updatedAt), {
                      addSuffix: true,
                    })}
                  </p>
                  {pr.status === "failed" && pr.failureReason ? (
                    <p className="rounded-md border border-red-500/25 bg-red-500/8 px-2.5 py-1.5 text-[11px] text-red-700 dark:text-red-300">
                      {pr.failureReason}
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bento Row 3: Setup Funnel + AI Provider Breakdown */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <Card className="border-border bg-card shadow-xs lg:col-span-7">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              User Setup Funnel
            </CardTitle>
            <CardDescription className="text-xs">
              Where new users convert from signup to their first AI review.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {funnelSteps.map((step) => {
              const pct =
                metrics.totalUsers > 0
                  ? Math.round((step.value / metrics.totalUsers) * 100)
                  : 0;
              return (
                <div key={step.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      {step.label}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {step.value} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary to-brand-gold transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs lg:col-span-5">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Brain className="size-4 text-primary" />
              <CardTitle className="text-sm font-semibold">
                AI Providers &amp; Models
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Providers selected by BYOK users (keys stay encrypted).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {metrics.providerStats.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No BYOK keys configured yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {metrics.providerStats.map((item) => {
                  const pct = Math.round((item.count / maxProviderCount) * 100);
                  return (
                    <div key={item.provider} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium capitalize">
                          {item.provider}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {item.count} user{item.count === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {metrics.topModels.length > 0 ? (
              <div className="border-t border-border pt-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Top Models
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {metrics.topModels.map((item) => (
                    <span
                      key={item.model}
                      className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[11px]"
                    >
                      {item.model}{" "}
                      <span className="text-primary">×{item.count}</span>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {/* Bento Row 3: 14-Day Activity Bar Chart */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-4">
          <div>
            <CardTitle className="text-sm font-semibold">
              14-Day Activity
            </CardTitle>
            <CardDescription className="text-xs">
              Daily pull requests received and new user signups.
            </CardDescription>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-xs bg-primary" />
              PRs
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-xs bg-foreground/65" />
              Signups
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex h-44 items-end gap-1.5 sm:gap-2.5">
            {metrics.dailyActivity.map((day) => {
              const prHeight = Math.round((day.prs / maxDaily) * 100);
              const signupHeight = Math.round((day.signups / maxDaily) * 100);
              return (
                <div
                  key={day.dateKey}
                  title={`${day.label}: ${day.prs} PRs, ${day.signups} signups`}
                  className="group flex flex-1 flex-col items-center gap-2"
                >
                  <div className="flex h-36 w-full items-end justify-center gap-0.5 rounded-md bg-muted/25 px-0.5 pb-0.5 sm:gap-1">
                    <div
                      className="w-1/2 rounded-t-xs bg-primary transition-all group-hover:opacity-85"
                      style={{
                        height: day.prs > 0 ? `${Math.max(8, prHeight)}%` : "2px",
                        opacity: day.prs > 0 ? 1 : 0.25,
                      }}
                    />
                    <div
                      className="w-1/2 rounded-t-xs bg-foreground/65 transition-all group-hover:opacity-90"
                      style={{
                        height:
                          day.signups > 0
                            ? `${Math.max(8, signupHeight)}%`
                            : "2px",
                        opacity: day.signups > 0 ? 1 : 0.2,
                      }}
                    />
                  </div>
                  <span className="hidden text-[10px] text-muted-foreground tabular-nums sm:block">
                    {day.label.split(" ")[1]}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Bento Row 4: Searchable Users Table */}
      <Card className="overflow-hidden border-border bg-card shadow-xs">
        <CardHeader className="flex flex-col gap-3 border-b border-border/60 bg-muted/20 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">
              Users ({filteredUsers.length})
            </CardTitle>
            <CardDescription className="text-xs">
              All accounts, GitHub connections, synced repos, and BYOK setup.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, email, model..."
                className="h-8 bg-background pl-8 text-xs"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-border bg-background p-0.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "github", label: "GitHub" },
                  { id: "byok", label: "BYOK" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={cn(
                    "relative rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                    filterMode === tab.id
                      ? "text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {filterMode === tab.id ? (
                    <motion.span
                      layoutId="admin-user-filter-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-md bg-primary"
                    />
                  ) : null}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              ))}
            </div>

            <Select
              value={sortMode}
              onValueChange={(value) => {
                if (value === "newest" || value === "prs" || value === "repos") {
                  setSortMode(value);
                }
              }}
            >
              <SelectTrigger className="h-8 w-32 bg-background text-xs">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="prs">Most PRs</SelectItem>
                <SelectItem value="repos">Most repos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b border-border/60 bg-muted/15 text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">GitHub</th>
                <th className="px-4 py-3 font-medium">Repos</th>
                <th className="px-4 py-3 font-medium">Reviews</th>
                <th className="px-4 py-3 font-medium">AI Key</th>
                <th className="px-4 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-muted-foreground"
                  >
                    No users match this filter.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="transition-colors hover:bg-muted/25"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-8 border border-border">
                          {user.image ? (
                            <AvatarImage src={user.image} alt={user.name} />
                          ) : null}
                          <AvatarFallback className="text-[10px] font-semibold">
                            {getInitials(user.name, user.email)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {user.name}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {user.githubConnected ? (
                        <span className={statusBadge("success")}>
                          {user.githubLogin ? `@${user.githubLogin}` : "Connected"}
                        </span>
                      ) : (
                        <span className={statusBadge("neutral")}>Not linked</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium tabular-nums">
                      {user.syncedRepos}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <span className="font-medium">{user.reviewedPrs}</span>
                      <span className="text-muted-foreground">
                        {" "}
                        / {user.totalPrs}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {user.byokProvider ? (
                        <div className="space-y-0.5">
                          <p className="font-mono text-[11px] text-foreground">
                            {user.byokModel}
                          </p>
                          <p className="text-[10px] capitalize text-muted-foreground">
                            {user.byokProvider} · {user.byokHint}
                          </p>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td
                      suppressHydrationWarning
                      className="px-4 py-3 text-muted-foreground"
                    >
                      {formatDistanceToNow(new Date(user.createdAt), {
                        addSuffix: true,
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Bento Row 6: Recent Failures */}
      <Card className="overflow-hidden border-border bg-card shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 bg-muted/20 py-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 text-amber-500" />
            <div>
              <CardTitle className="text-sm font-semibold">
                Recent Failures
              </CardTitle>
              <CardDescription className="text-xs">
                Failed syncs &amp; PR reviews with failure reasons.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="divide-y divide-border/50 p-0">
          {metrics.recentFailures.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <CheckCircle2 className="mb-2 size-5 text-emerald-500" />
              <p className="text-xs font-medium">No failures recorded</p>
            </div>
          ) : (
            metrics.recentFailures.map((item) => (
              <div key={item.id} className="space-y-1 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold">
                    {item.title}
                  </p>
                  <span className={statusBadge("danger")}>{item.kind}</span>
                </div>
                <p
                  suppressHydrationWarning
                  className="truncate font-mono text-[11px] text-muted-foreground"
                >
                  {item.repoFullName} ·{" "}
                  {formatDistanceToNow(new Date(item.updatedAt), {
                    addSuffix: true,
                  })}
                </p>
                <p className="line-clamp-2 text-[11px] text-red-700 dark:text-red-300">
                  {item.detail}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
