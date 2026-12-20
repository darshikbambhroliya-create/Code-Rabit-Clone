import Link from "next/link";
import { Suspense } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  FolderGit2,
  GitBranch,
  GitPullRequest,
  Settings,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireAuth } from "@/features/auth/actions";
import { DashboardHeader } from "@/features/dashboard/component/dashboardHeader";
import { statusBadge } from "@/features/dashboard/component/status-style";
import { getDashboardStats } from "@/features/dashboard/server/stats";
import {
  getInstallationStatus,
  getUserInstallationId,
} from "@/features/github/action/installation";
import { cn } from "@/lib/utils";

function getStatusTone(
  status: string
): "success" | "warning" | "danger" | "info" | "neutral" {
  const normalized = status.toLowerCase();
  if (normalized === "synced" || normalized === "reviewed") return "success";
  if (normalized === "syncing" || normalized === "processing") return "info";
  if (normalized === "pending") return "warning";
  if (normalized === "failed") return "danger";
  return "neutral";
}

function getFirstName(name?: string | null, email?: string) {
  const trimmed = name?.trim();
  if (trimmed) {
    return trimmed.split(/\s+/)[0];
  }
  return email?.split("@")[0] ?? "there";
}

async function DashboardContent() {
  const session = await requireAuth();
  const userId = session.user.id;

  const [installation, installationId] = await Promise.all([
    getInstallationStatus(userId),
    getUserInstallationId(userId),
  ]);

  const stats = await getDashboardStats(installationId);
  const firstName = getFirstName(session.user.name, session.user.email);
  const reviewRate =
    stats.totalPrs > 0
      ? Math.round((stats.reviewedPrs / stats.totalPrs) * 100)
      : 0;
  const attentionCount =
    stats.activePrs + stats.failedPrs + stats.syncingRepos + stats.failedRepos;

  return (
    <div className="space-y-6 pt-6">
      {/* Welcome Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-gradient-to-br from-blue-500/10 via-background to-emerald-500/5 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                statusBadge(installation.connected ? "success" : "warning"),
                "rounded-full px-2.5"
              )}
            >
              {installation.connected
                ? `GitHub connected${installation.accountLogin ? ` · @${installation.accountLogin}` : ""}`
                : "GitHub App not connected"}
            </span>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight">
            Welcome back, {firstName}
          </h2>
          <p className="max-w-xl text-sm text-muted-foreground">
            {installation.connected
              ? "Monitor synced codebases, index coverage, and automated AI pull request reviews."
              : "Connect your GitHub App to start indexing repositories and reviewing pull requests automatically."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {installation.connected ? (
            <>
              <Button
                size="sm"
                nativeButton={false}
                render={<Link href="/dashboard/Repos" />}
              >
                <FolderGit2 className="size-3.5" />
                Repositories
              </Button>
              <Button
                size="sm"
                variant="outline"
                nativeButton={false}
                render={<Link href="/dashboard/PullRequests" />}
              >
                <GitPullRequest className="size-3.5" />
                Pull Requests
              </Button>
              <Button
                size="icon-sm"
                variant="outline"
                nativeButton={false}
                render={
                  <Link href="/dashboard/settings" aria-label="Settings" />
                }
              >
                <Settings className="size-3.5" />
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href="/dashboard/GithubApp" />}
            >
              Connect GitHub App
              <ArrowRight className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Onboarding Steps (when not connected) */}
      {!installation.connected ? (
        <Card className="border-dashed bg-muted/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="size-4 text-blue-500" />
              Get started in 3 steps
            </CardTitle>
            <CardDescription>
              Set up automated, context-aware AI reviews for your repos.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-3">
            {[
              {
                step: "1",
                title: "Connect GitHub App",
                text: "Install the app and choose which repositories it can access.",
                href: "/dashboard/GithubApp",
              },
              {
                step: "2",
                title: "Sync a codebase",
                text: "Index your repo files into Pinecone for full-context PR reviews.",
                href: "/dashboard/Repos",
              },
              {
                step: "3",
                title: "Open a pull request",
                text: "Webhooks trigger AI feedback and log every review in history.",
                href: "/dashboard/PullRequests",
              },
            ].map((item) => (
              <Link
                key={item.step}
                href={item.href}
                className="group rounded-xl border border-border/70 bg-background p-4 transition-colors hover:border-blue-500/40 hover:bg-blue-500/5"
              >
                <span className="inline-flex size-6 items-center justify-center rounded-full bg-blue-500/10 text-xs font-semibold text-blue-600 dark:text-blue-400">
                  {item.step}
                </span>
                <p className="mt-3 text-sm font-semibold group-hover:text-blue-600 dark:group-hover:text-blue-400">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.text}
                </p>
              </Link>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Summary Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="border-border/70">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription className="text-xs font-medium">
                Synced repositories
              </CardDescription>
              <FolderGit2 className="size-4 text-emerald-500" />
            </div>
            <CardTitle className="text-3xl font-semibold tabular-nums">
              {stats.syncedRepos}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {stats.syncingRepos > 0
              ? `${stats.syncingRepos} currently syncing`
              : "Ready for context-aware reviews"}
          </CardContent>
        </Card>

        <Card className="border-border/70">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription className="text-xs font-medium">
                Code chunks indexed
              </CardDescription>
              <Database className="size-4 text-blue-500" />
            </div>
            <CardTitle className="text-3xl font-semibold tabular-nums">
              {stats.totalChunks.toLocaleString()}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Stored in Pinecone document namespaces
          </CardContent>
        </Card>

        <Card className="border-border/70">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription className="text-xs font-medium">
                PRs reviewed
              </CardDescription>
              <CheckCircle2 className="size-4 text-purple-500" />
            </div>
            <CardTitle className="text-3xl font-semibold tabular-nums">
              {stats.reviewedPrs}
              <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                / {stats.totalPrs}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-purple-500 transition-all"
                style={{ width: `${reviewRate}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">
              {reviewRate}% completion rate
            </p>
          </CardContent>
        </Card>

        <Card
          className={cn(
            "border-border/70",
            stats.failedPrs + stats.failedRepos > 0 && "border-amber-500/35"
          )}
        >
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription className="text-xs font-medium">
                Active &amp; failed
              </CardDescription>
              <AlertTriangle
                className={cn(
                  "size-4",
                  stats.failedPrs + stats.failedRepos > 0
                    ? "text-amber-500"
                    : "text-muted-foreground"
                )}
              />
            </div>
            <CardTitle className="text-3xl font-semibold tabular-nums">
              {attentionCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground tabular-nums">
            {stats.activePrs + stats.syncingRepos} in progress ·{" "}
            {stats.failedPrs + stats.failedRepos} failed
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Pull Requests */}
        <Card className="overflow-hidden border-border/70">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 bg-muted/20 py-4">
            <div>
              <CardTitle className="text-sm font-semibold">
                Recent pull requests
              </CardTitle>
              <CardDescription className="text-xs">
                Latest webhook activity across your repos.
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<Link href="/dashboard/PullRequests" />}
              className="gap-1 text-xs"
            >
              View all
              <ArrowRight className="size-3" />
            </Button>
          </CardHeader>

          <CardContent className="divide-y divide-border/50 p-0">
            {stats.recentPrs.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <GitPullRequest className="mb-2 size-6 text-muted-foreground" />
                <p className="text-sm font-medium">No pull requests yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Open a PR on a connected repo to see reviews here.
                </p>
              </div>
            ) : (
              stats.recentPrs.map((pr) => (
                <Link
                  key={pr.id}
                  href="/dashboard/PullRequests"
                  className="flex items-start justify-between gap-3 p-4 transition-colors hover:bg-muted/30"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-blue-600 tabular-nums dark:text-blue-400">
                        #{pr.prNumber}
                      </span>
                      <p className="truncate text-sm font-medium">{pr.title}</p>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {pr.repoFullName} · Updated{" "}
                      {formatDistanceToNow(new Date(pr.updatedAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>

                  <span
                    className={cn(
                      statusBadge(getStatusTone(pr.status)),
                      "shrink-0"
                    )}
                  >
                    {pr.status}
                  </span>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Repo Syncs */}
        <Card className="overflow-hidden border-border/70">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 bg-muted/20 py-4">
            <div>
              <CardTitle className="text-sm font-semibold">
                Recent repository syncs
              </CardTitle>
              <CardDescription className="text-xs">
                Latest codebase indexing jobs.
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<Link href="/dashboard/Repos" />}
              className="gap-1 text-xs"
            >
              View all
              <ArrowRight className="size-3" />
            </Button>
          </CardHeader>

          <CardContent className="divide-y divide-border/50 p-0">
            {stats.recentSyncs.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <FolderGit2 className="mb-2 size-6 text-muted-foreground" />
                <p className="text-sm font-medium">No synced repos yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Visit Repositories to sync your first codebase.
                </p>
              </div>
            ) : (
              stats.recentSyncs.map((sync) => (
                <Link
                  key={sync.id}
                  href="/dashboard/Repos"
                  className="flex items-start justify-between gap-3 p-4 transition-colors hover:bg-muted/30"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-medium">
                      {sync.repoFullName}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <GitBranch className="size-3 text-blue-500/80" />
                        {sync.branch}
                      </span>
                      <span className="tabular-nums">
                        {sync.chunkCount.toLocaleString()} chunks
                      </span>
                      <span>
                        {sync.syncedAt
                          ? formatDistanceToNow(new Date(sync.syncedAt), {
                              addSuffix: true,
                            })
                          : formatDistanceToNow(new Date(sync.updatedAt), {
                              addSuffix: true,
                            })}
                      </span>
                    </div>
                  </div>

                  <span
                    className={cn(
                      statusBadge(getStatusTone(sync.status)),
                      "shrink-0"
                    )}
                  >
                    {sync.status}
                  </span>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 pt-6">
      <div className="h-32 animate-pulse rounded-2xl border border-border/60 bg-muted/40" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-xl border border-border/60 bg-muted/40"
          />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-xl border border-border/60 bg-muted/40" />
        <div className="h-72 animate-pulse rounded-xl border border-border/60 bg-muted/40" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <>
      <DashboardHeader
        title="Overview"
        description="Your AI code review workspace at a glance."
      />

      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </>
  );
}
