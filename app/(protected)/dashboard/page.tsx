import Link from "next/link";
import { Suspense } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  FolderGit2,
  GitBranch,
  GitPullRequest,
  KeyRound,
  RefreshCw,
  Settings,
  Sparkles,
} from "lucide-react";
import {
  HankoStamp,
  PagodaScene,
  SakuraBranch,
} from "@/components/japanese-art";
import { BackgroundBeams } from "@/components/ui/background-beams";
import { Button } from "@/components/ui/button";
import { CardSpotlight } from "@/components/ui/card-spotlight";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getUserAiConfig } from "@/features/ai/resolve-model";
import { requireAuth } from "@/features/auth/actions";
import { DashboardHeader } from "@/features/dashboard/component/dashboardHeader";
import { statusBadge } from "@/features/dashboard/component/status-style";
import { getDashboardStats } from "@/features/dashboard/server/stats";
import {
  getInstallationStatus,
  getUserInstallationId,
} from "@/features/github/action/installation";
import { FREE_MAX_REPOS } from "@/features/repo-sync/server/quota";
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

  const [installation, installationId, aiConfig] = await Promise.all([
    getInstallationStatus(userId),
    getUserInstallationId(userId),
    getUserAiConfig(userId).catch(() => null),
  ]);

  const stats = await getDashboardStats(installationId);
  const firstName = getFirstName(session.user.name, session.user.email);
  const attentionCount =
    stats.activePrs + stats.failedPrs + stats.syncingRepos + stats.failedRepos;
  const syncPercent = Math.min(
    100,
    Math.round((stats.syncedRepos / FREE_MAX_REPOS) * 100)
  );
  const reviewPercent = Math.min(
    100,
    Math.round((stats.monthlyReviewsUsed / stats.monthlyReviewLimit) * 100)
  );
  const isReviewLimitReached =
    stats.monthlyReviewsUsed >= stats.monthlyReviewLimit;

  return (
    <div className="space-y-4 pt-6 sm:space-y-5">
      {/* Bento Row 1: Wide Welcome Card (7) + Stacked Repos Stats (5) */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        {/* Welcome Bento Card with Aceternity Beams, Sakura Branch, Pagoda Enso & Seigaiha Waves */}
        <div className="relative isolate flex min-h-[248px] flex-col justify-between overflow-hidden rounded-xl border border-border bg-card p-6 shadow-xs sm:p-7 lg:col-span-7">
          <BackgroundBeams className="opacity-45" />
          <SakuraBranch className="absolute -top-3 -right-6 -z-10 w-[230px] text-foreground/85 sm:w-[270px]" />
          <PagodaScene
            variant="enso"
            className="absolute right-4 -bottom-2 -z-10 w-[145px] text-foreground/55 sm:right-6 sm:w-[175px]"
          />
          <div className="bg-seigaiha pointer-events-none absolute inset-x-0 bottom-0 -z-20 h-20 opacity-65 [mask-image:linear-gradient(to_top,#000_0%,transparent_100%)]" />

          <div className="relative z-10 max-w-md space-y-2.5">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Welcome back, {firstName}
            </h2>

            <span
              className={cn(
                statusBadge(installation.connected ? "success" : "warning"),
                "gap-1.5 rounded-full px-2.5"
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  installation.connected ? "bg-emerald-500" : "bg-amber-500"
                )}
              />
              {installation.connected
                ? `GitHub connected${installation.accountLogin ? ` · @${installation.accountLogin}` : ""}`
                : "GitHub App not connected"}
            </span>

            <p className="text-sm text-muted-foreground">
              {installation.connected
                ? "Monitor your synced repositories and recent pull request activity."
                : "Connect your GitHub App to sync repositories and get automated AI reviews."}
            </p>
          </div>

          <div className="relative z-10 mt-6 flex flex-wrap items-center gap-2.5">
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
                  className="bg-background/70 backdrop-blur-xs"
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
                  className="bg-background/70 backdrop-blur-xs"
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

        {/* Right Stacked Stat Bento Tiles */}
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          <CardSpotlight className="flex flex-col justify-between p-5">
            <p className="text-xs font-medium text-muted-foreground">
              Total Repositories
            </p>
            <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">
              {stats.totalRepos !== null ? stats.totalRepos : "—"}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {installation.connected
                ? "Accessible via GitHub App"
                : "Connect GitHub App to load"}
            </p>
          </CardSpotlight>

          <CardSpotlight className="flex flex-col justify-between p-5">
            <p className="text-xs font-medium text-muted-foreground">
              Synced Repositories
            </p>
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
              {stats.syncedRepos}
              <span className="ml-1.5 text-lg font-normal text-muted-foreground">
                / {FREE_MAX_REPOS}
              </span>
            </p>
            <div className="mt-3 space-y-2">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-brand-gold transition-all"
                  style={{ width: `${syncPercent}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {stats.syncingRepos > 0
                  ? `${stats.syncingRepos} currently syncing`
                  : "Ready for AI reviews"}
              </p>
            </div>
          </CardSpotlight>

          <CardSpotlight
            className={cn(
              "flex flex-col justify-between p-5",
              isReviewLimitReached && "border-amber-500/45"
            )}
          >
            <p className="text-xs font-medium text-muted-foreground">
              PR Reviews (30 days)
            </p>
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
              {stats.monthlyReviewsUsed}
              <span className="ml-1.5 text-lg font-normal text-muted-foreground">
                / {stats.monthlyReviewLimit}
              </span>
            </p>
            <div className="mt-3 space-y-2">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    isReviewLimitReached
                      ? "bg-amber-500"
                      : "bg-gradient-to-r from-primary to-brand-gold"
                  )}
                  style={{ width: `${reviewPercent}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {isReviewLimitReached
                  ? "Limit reached · rolling 30-day window"
                  : `${stats.monthlyReviewLimit - stats.monthlyReviewsUsed} left · rolling 30-day window`}
              </p>
            </div>
          </CardSpotlight>
        </div>
      </div>

      {/* Onboarding Steps (shown only when GitHub App is not connected) */}
      {!installation.connected ? (
        <Card className="border-dashed border-primary/35 bg-muted/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="size-4 text-primary" />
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
                title: "Sync a repository",
                text: "Sync your repository so the AI understands your codebase.",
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
                className="group rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/45 hover:bg-primary/5"
              >
                <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary/12 text-xs font-semibold text-primary">
                  {item.step}
                </span>
                <p className="mt-3 text-sm font-semibold group-hover:text-primary">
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

      {/* Bento Row 2: AI API Key + Active & Failed + Quick Actions */}
      <div className="grid gap-4 sm:gap-5 md:grid-cols-3">
        {/* AI API Key Bento Card */}
        <Link href="/dashboard/settings" className="group block h-full">
          <CardSpotlight className="flex h-full flex-col justify-between p-5">
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                AI API Key
              </span>
              <HankoStamp char="鍵" className="size-7 text-xs" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight">
              {aiConfig ? "Connected" : "Not added"}
            </p>
            <div className="mt-3 flex items-center gap-2 truncate text-xs text-muted-foreground">
              <KeyRound
                className={cn(
                  "size-3.5 shrink-0",
                  aiConfig ? "text-emerald-500" : "text-amber-500"
                )}
              />
              <span className="truncate font-mono">
                {aiConfig
                  ? `${aiConfig.model} · ${aiConfig.thinkingPower}`
                  : "Add key in Settings to sync"}
              </span>
            </div>
          </CardSpotlight>
        </Link>

        {/* Active & Failed Bento Card */}
        <CardSpotlight
          className={cn(
            "flex flex-col justify-between p-5",
            stats.failedPrs + stats.failedRepos > 0 && "border-amber-500/40"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Active &amp; Failed
            </span>
            <AlertTriangle
              className={cn(
                "size-4",
                stats.failedPrs + stats.failedRepos > 0
                  ? "text-amber-500"
                  : "text-muted-foreground"
              )}
            />
          </div>
          <p className="mt-2 text-4xl font-semibold tracking-tight tabular-nums">
            {attentionCount}
          </p>
          <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
            <span
              className={cn(
                "size-2 rounded-full",
                attentionCount === 0
                  ? "bg-emerald-500"
                  : stats.failedPrs + stats.failedRepos > 0
                    ? "bg-amber-500"
                    : "bg-indigo-500"
              )}
            />
            {attentionCount === 0
              ? "All queues clear"
              : `${stats.activePrs + stats.syncingRepos} in progress · ${stats.failedPrs + stats.failedRepos} failed`}
          </div>
        </CardSpotlight>

        {/* Quick Actions Bento Card */}
        <Card className="flex flex-col justify-between border-border bg-card shadow-xs">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardDescription className="text-xs font-medium">
                Quick Actions
              </CardDescription>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                ready
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-1.5 pt-0">
            <Link
              href="/dashboard/Repos"
              className="flex items-center justify-between rounded-lg border border-border/70 bg-background/60 px-3 py-2 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-primary/5"
            >
              <span className="inline-flex items-center gap-2">
                <RefreshCw className="size-3.5 text-primary" />
                Sync Repositories
              </span>
              <ChevronRight className="size-3.5 text-muted-foreground" />
            </Link>
            <Link
              href="/dashboard/PullRequests"
              className="flex items-center justify-between rounded-lg border border-border/70 bg-background/60 px-3 py-2 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-primary/5"
            >
              <span className="inline-flex items-center gap-2">
                <GitPullRequest className="size-3.5 text-primary" />
                Review Pull Requests
              </span>
              <ChevronRight className="size-3.5 text-muted-foreground" />
            </Link>
            <Link
              href="/dashboard/settings"
              className="flex items-center justify-between rounded-lg border border-border/70 bg-background/60 px-3 py-2 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-primary/5"
            >
              <span className="inline-flex items-center gap-2">
                <KeyRound className="size-3.5 text-primary" />
                Configure AI Key
              </span>
              <ChevronRight className="size-3.5 text-muted-foreground" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Bento Row 3: Recent Activity Feeds */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
        {/* Recent Pull Requests */}
        <Card className="relative isolate overflow-hidden border-border bg-card shadow-xs">
          <div className="bg-seigaiha pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-14 opacity-40 [mask-image:linear-gradient(to_top,#000_0%,transparent_100%)]" />
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 bg-muted/20 py-4">
            <div>
              <CardTitle className="text-sm font-semibold">
                Recent Pull Requests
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
                      <span className="text-xs font-medium text-primary tabular-nums">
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

        {/* Recent Repository Syncs */}
        <Card className="relative isolate overflow-hidden border-border bg-card shadow-xs">
          <div className="bg-seigaiha pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-14 opacity-40 [mask-image:linear-gradient(to_top,#000_0%,transparent_100%)]" />
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 bg-muted/20 py-4">
            <div>
              <CardTitle className="text-sm font-semibold">
                Recent Repository Syncs
              </CardTitle>
              <CardDescription className="text-xs">
                Latest repository sync activity.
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
                  className="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-muted/30"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-sm font-medium">
                      {sync.repoFullName}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 rounded border border-border/70 bg-muted/40 px-1.5 py-0.5 font-mono text-[11px]">
                        <GitBranch className="size-3 text-primary/80" />
                        {sync.branch}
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
    <div className="space-y-5 pt-6">
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="h-[248px] animate-pulse rounded-xl border border-border/60 bg-muted/40 lg:col-span-7" />
        <div className="grid gap-4 lg:col-span-5">
          <div className="h-[116px] animate-pulse rounded-xl border border-border/60 bg-muted/40" />
          <div className="h-[116px] animate-pulse rounded-xl border border-border/60 bg-muted/40" />
        </div>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-36 animate-pulse rounded-xl border border-border/60 bg-muted/40"
          />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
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
