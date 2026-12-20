import Image from "next/image";
import Link from "next/link";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  GitBranch,
  GitMerge,
  GitPullRequest,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/ui/mode-toggle";

const features = [
  {
    icon: Database,
    title: "Full-codebase RAG",
    description:
      "Chunks and indexes your repository into isolated Pinecone namespaces so reviews understand surrounding files, types, and conventions.",
    accent: "text-blue-600 bg-blue-500/10 border-blue-500/20 dark:text-blue-400",
  },
  {
    icon: Workflow,
    title: "Durable Inngest pipelines",
    description:
      "Syncs and reviews run in retry-safe background steps with live polling, one-click cancellation, and instant status toasts.",
    accent:
      "text-purple-600 bg-purple-500/10 border-purple-500/20 dark:text-purple-400",
  },
  {
    icon: GitPullRequest,
    title: "Automated PR comments",
    description:
      "GitHub webhooks trigger reviews on opened, updated, and reopened PRs and post structured markdown feedback directly on GitHub.",
    accent: "text-cyan-600 bg-cyan-500/10 border-cyan-500/20 dark:text-cyan-400",
  },
  {
    icon: AlertOctagon,
    title: "Severity-coded feedback",
    description:
      "Automatically separates critical bugs, suggestions, and clean code highlights so reviewers focus on what actually matters.",
    accent: "text-red-600 bg-red-500/10 border-red-500/20 dark:text-red-400",
  },
  {
    icon: GitMerge,
    title: "Merge & audit tracking",
    description:
      "See live merge status, who merged each PR, and catch changes merged before an AI review completed.",
    accent:
      "text-amber-600 bg-amber-500/10 border-amber-500/20 dark:text-amber-400",
  },
  {
    icon: ShieldCheck,
    title: "Direct PR controls",
    description:
      "Close or reopen pull requests straight from your dashboard with built-in handling for deleted branches and permissions.",
    accent:
      "text-emerald-600 bg-emerald-500/10 border-emerald-500/20 dark:text-emerald-400",
  },
];

const steps = [
  {
    number: "01",
    title: "Connect your GitHub App",
    description:
      "Install ChaiCodeReview in one click and choose which repositories to grant access to.",
  },
  {
    number: "02",
    title: "Sync your codebase",
    description:
      "Click Sync on any repository to filter source files, chunk them cleanly, and index them in Pinecone.",
  },
  {
    number: "03",
    title: "Open a pull request",
    description:
      "Webhooks trigger context-aware AI reviews automatically — posted on GitHub and saved in your history.",
  },
];

const diffLines = [
  { type: "ctx", line: "export async function getUserRepo(id: string) {" },
  { type: "del", line: "-  const repo = await db.repo.findUnique({ where: { id } });" },
  { type: "del", line: "-  return repo.fullName;" },
  { type: "add", line: "+  const repo = await db.repo.findUnique({ where: { id } });" },
  { type: "add", line: "+  if (!repo) return null;" },
  { type: "add", line: "+  return repo.fullName;" },
  { type: "ctx", line: "}" },
];

export default function HomePage() {
  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip bg-background text-foreground">
      {/* Background radial glow & subtle grid */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[760px] bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--primary)_18%,transparent),transparent_65%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] bg-[linear-gradient(to_right,color-mix(in_oklch,var(--border)_45%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklch,var(--border)_45%,transparent)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_60%,transparent_100%)]" />

      {/* Sticky Navigation */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/75 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="overflow-hidden rounded-lg border border-border/70 bg-background shadow-xs">
              <Image
                src="/logo.png"
                alt="ChaiCodeReview"
                width={30}
                height={30}
                className="shrink-0"
              />
            </div>
            <span className="text-sm font-semibold tracking-tight">
              ChaiCodeReview
            </span>
            <span className="rounded-md border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
              AI
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a
              href="#preview"
              className="transition-colors hover:text-foreground"
            >
              Preview
            </a>
            <a
              href="#how-it-works"
              className="transition-colors hover:text-foreground"
            >
              How it works
            </a>
            <a
              href="#features"
              className="transition-colors hover:text-foreground"
            >
              Features
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ModeToggle />
            <Button
              size="sm"
              variant="ghost"
              nativeButton={false}
              render={<Link href="/dashboard" />}
              className="hidden sm:inline-flex"
            >
              Dashboard
            </Button>
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href="/sign-in" />}
            >
              Sign In
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto flex max-w-6xl flex-col items-center px-4 pt-20 pb-16 text-center sm:px-6 sm:pt-28">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-xs font-medium text-primary shadow-xs">
            <Sparkles className="size-3.5" />
            AI code review powered by full-repo RAG
          </div>

          <h1 className="mt-6 max-w-4xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Review every pull request with{" "}
            <span className="bg-gradient-to-r from-blue-600 via-primary to-cyan-500 bg-clip-text text-transparent dark:from-blue-400 dark:to-cyan-300">
              full codebase context
            </span>
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Connect your GitHub App, index your repositories into Pinecone, and
            ship faster with structured AI reviews posted right on GitHub and
            tracked inside one sleek dashboard.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/sign-in" />}
              className="gap-2 shadow-sm"
            >
              Start reviewing
              <ArrowRight className="size-4" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              nativeButton={false}
              render={<Link href="/dashboard" />}
              className="bg-background/70"
            >
              Open dashboard
            </Button>
          </div>

          {/* Stack strip */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground">
            {[
              "GitHub App",
              "Pinecone Vector DB",
              "Inngest Workflows",
              "Next.js 16",
              "PostgreSQL + Prisma",
            ].map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-primary/60" />
                {item}
              </span>
            ))}
          </div>
        </section>

        {/* Product Preview Mockup */}
        <section
          id="preview"
          className="mx-auto max-w-6xl px-4 pb-24 sm:px-6"
        >
          <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xl shadow-primary/10">
            {/* Window Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-muted/40 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-red-400/80" />
                  <span className="size-2.5 rounded-full bg-amber-400/80" />
                  <span className="size-2.5 rounded-full bg-emerald-400/80" />
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  acme/web-app · PR #42
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="size-3" />
                  Reviewed
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-blue-700 dark:text-blue-300">
                  <GitBranch className="size-3" />
                  main
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-amber-800 dark:text-amber-300">
                  <Lock className="size-3" />
                  private
                </span>
              </div>
            </div>

            {/* Preview Body */}
            <div className="grid divide-y divide-border/60 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
              {/* Diff Column */}
              <div className="bg-muted/15 p-5 lg:col-span-6">
                <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono font-medium text-foreground">
                    src/server/repos.ts
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <RefreshCw className="size-3" />
                    Indexed in Pinecone
                  </span>
                </div>

                <div className="overflow-x-auto rounded-xl border border-border/70 bg-background p-3 font-mono text-xs leading-6">
                  {diffLines.map((entry, index) => (
                    <div
                      key={index}
                      className={
                        entry.type === "add"
                          ? "rounded bg-emerald-500/12 px-2 text-emerald-800 dark:text-emerald-300"
                          : entry.type === "del"
                            ? "rounded bg-red-500/12 px-2 text-red-800 dark:text-red-300"
                            : "px-2 text-muted-foreground"
                      }
                    >
                      {entry.line}
                    </div>
                  ))}
                </div>
              </div>

              {/* AI Review Column */}
              <div className="space-y-3 p-5 lg:col-span-6">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Zap className="size-3.5 text-primary" />
                    ChaiCodeReview AI Feedback
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    with 8 codebase snippets
                  </span>
                </div>

                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-900 dark:text-emerald-200">
                  <p className="mb-1 flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="size-3.5" />
                    What looks good
                  </p>
                  Added null check before accessing{" "}
                  <code className="rounded bg-background/70 px-1 font-mono">
                    repo.fullName
                  </code>
                  , preventing runtime crashes on missing records.
                </div>

                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-950 dark:text-amber-200">
                  <p className="mb-1 flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="size-3.5" />
                    Suggestion
                  </p>
                  Add{" "}
                  <code className="rounded bg-background/70 px-1 font-mono">
                    select: &#123; fullName: true &#125;
                  </code>{" "}
                  to avoid fetching unused columns from PostgreSQL.
                </div>

                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-950 dark:text-red-200">
                  <p className="mb-1 flex items-center gap-1.5 font-semibold text-red-700 dark:text-red-300">
                    <AlertOctagon className="size-3.5" />
                    Critical check
                  </p>
                  Verify the caller validates{" "}
                  <code className="rounded bg-background/70 px-1 font-mono">
                    installationId
                  </code>{" "}
                  ownership before exposing private repository names.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-y border-border/60 bg-muted/20 py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                How it works
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                From connect to first review in minutes
              </h2>
              <p className="mt-3 text-sm text-muted-foreground sm:text-base">
                Zero CI config files required. Connect once and every pull
                request gets full-context feedback automatically.
              </p>
            </div>

            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {steps.map((step) => (
                <div
                  key={step.number}
                  className="relative rounded-2xl border border-border/70 bg-card p-6 shadow-xs"
                >
                  <span className="font-mono text-2xl font-bold text-primary/40">
                    {step.number}
                  </span>
                  <h3 className="mt-3 text-base font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Features
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Built for real-world engineering workflows
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Everything you need to index repositories, review pull requests,
              and audit code quality across every branch.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-border/70 bg-card p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md hover:shadow-primary/5"
              >
                <div
                  className={`inline-flex size-10 items-center justify-center rounded-xl border ${feature.accent}`}
                >
                  <feature.icon className="size-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-br from-blue-600/12 via-card to-cyan-500/10 p-8 text-center sm:p-14">
            <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to catch bugs before they merge?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
              Sign in with GitHub, sync your first repository, and get
              context-aware pull request reviews in seconds.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href="/sign-in" />}
                className="gap-2"
              >
                Get started with GitHub
                <ArrowRight className="size-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                nativeButton={false}
                render={<Link href="/dashboard" />}
              >
                View dashboard
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/60 bg-muted/15 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="ChaiCodeReview"
              width={22}
              height={22}
              className="rounded-md border border-border/60"
            />
            <span className="font-semibold text-foreground">
              ChaiCodeReview
            </span>
            <span>· AI Pull Request Reviewer</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/dashboard"
              className="transition-colors hover:text-foreground"
            >
              Overview
            </Link>
            <Link
              href="/dashboard/Repos"
              className="transition-colors hover:text-foreground"
            >
              Repositories
            </Link>
            <Link
              href="/dashboard/PullRequests"
              className="transition-colors hover:text-foreground"
            >
              Pull Requests
            </Link>
            <Link
              href="/dashboard/settings"
              className="transition-colors hover:text-foreground"
            >
              Settings
            </Link>
            <Link
              href="/sign-in"
              className="transition-colors hover:text-foreground"
            >
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
