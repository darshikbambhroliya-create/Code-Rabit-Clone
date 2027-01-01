import Image from "next/image";
import Link from "next/link";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Database,
  GitBranch,
  GitPullRequest,
  KeyRound,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  HankoStamp,
  PagodaScene,
  SakuraBranch,
  SakuraCorner,
  ToriiGitMark,
} from "@/components/japanese-art";
import { BackgroundBeams } from "@/components/ui/background-beams";
import { Button } from "@/components/ui/button";
import { CardSpotlight } from "@/components/ui/card-spotlight";
import { FlipWords } from "@/components/ui/flip-words";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { LandingAuthNav } from "@/features/auth/components/LandingAuthNav";

const diffLines = [
  { num: 1, type: "ctx", code: "export async function getUserRepo(id: string) {" },
  { num: 2, type: "ctx", code: "  const repo = await db.repo.findUnique({" },
  { num: 3, type: "del", code: "-   where: { id }," },
  { num: 4, type: "del", code: "- }); return repo.fullName;" },
  { num: 5, type: "add", code: "+   where: { id }," },
  { num: 6, type: "add", code: "+   select: { fullName: true }," },
  { num: 7, type: "add", code: "+ });" },
  { num: 8, type: "add", code: "+ if (!repo) return null;" },
  { num: 9, type: "add", code: "+ return repo.fullName;" },
  { num: 10, type: "ctx", code: "}" },
];

const providers = ["OpenAI", "Claude", "Gemini", "RapidRouter"];

const features = [
  {
    icon: RefreshCw,
    title: "Incremental repo sync",
    description:
      "Tracks the last synced commit SHA and updates only changed files in Pinecone — skipping unchanged branches with zero wasted writes.",
  },
  {
    icon: Database,
    title: "Per-file RAG & full-file tracing",
    description:
      "Searches Pinecone per changed file in parallel and includes full file context so the AI traces data flow from source to sink.",
  },
  {
    icon: Sparkles,
    title: "Fast Finder + Strong Critic",
    description:
      "On High/Max depth, a fast model drafts findings and your strongest model verifies fixes, runtime compatibility, and severity.",
  },
  {
    icon: GitPullRequest,
    title: "Structured output & live stamp",
    description:
      "Zod-validated reviews render clean code blocks and update a single MergeStamp 印 PR comment in-place with an instant 👀 reaction.",
  },
  {
    icon: Clock,
    title: "Permanent review history",
    description:
      "Append-only history preserves your AI-reviewed PRs and summaries even after a repository is removed to free a sync slot.",
  },
  {
    icon: KeyRound,
    title: "Bring your own AI key",
    description:
      "Use AES-256-GCM encrypted keys from RapidRouter, Anthropic, Google Gemini, or OpenAI — switch models and depth anytime.",
  },
];

export default function HomePage() {
  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-x-clip bg-background text-foreground">
      {/* Subtle architectural shoji hairline backdrop */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[760px] overflow-hidden">
        <div className="bg-shoji-grid absolute inset-0 opacity-65 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_0%,#000_45%,transparent_100%)]" />
      </div>

      {/* Sticky Navigation */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="overflow-hidden rounded-md border border-border bg-card shadow-xs">
              <Image
                src="/mergestamp-logo.png"
                alt="MergeStamp"
                width={28}
                height={28}
                className="shrink-0"
              />
            </div>
            <span className="text-sm font-semibold tracking-tight">
              MergeStamp
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              AI
            </span>
            <HankoStamp char="印" className="size-5 text-[10px]" />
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
            <a
              href="#plans"
              className="transition-colors hover:text-foreground"
            >
              Plans
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ModeToggle />
            <LandingAuthNav />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-4 px-4 py-8 sm:space-y-5 sm:px-6 sm:py-10">
        {/* Bento Row 1: Wide Hero (8) + Code Diff Preview (4) */}
        <section
          id="preview"
          className="grid gap-4 sm:gap-5 lg:grid-cols-12"
        >
          {/* Hero Bento Card */}
          <div className="relative isolate flex min-h-[340px] flex-col justify-between overflow-hidden rounded-xl border border-foreground/20 bg-card p-7 shadow-xs sm:p-10 lg:col-span-8">
            <BackgroundBeams className="opacity-45" />
            {/* Sakura branch + Pagoda sun art on the right */}
            <SakuraBranch className="absolute -top-2 -right-3 -z-10 w-[260px] text-foreground sm:w-[320px]" />
            <PagodaScene
              variant="sun"
              className="absolute right-4 bottom-0 -z-10 w-[170px] text-foreground opacity-90 sm:right-8 sm:w-[215px]"
            />
            <div className="bg-seigaiha pointer-events-none absolute inset-x-0 bottom-0 -z-20 h-20 opacity-45 [mask-image:linear-gradient(to_top,#000_0%,transparent_100%)]" />

            <div className="relative z-10 max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/85 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur-xs">
                <span className="size-1.5 rounded-full bg-primary" />
                Two-pass, structured AI PR reviews
              </div>

              <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl sm:leading-[1.08]">
                Review every pull request with{" "}
                <span className="inline-block">
                  <FlipWords
                    words={[
                      "full repo context",
                      "zero noise",
                      "verified fixes",
                      "structured output",
                    ]}
                    duration={2800}
                    className="px-0 text-primary"
                  />
                </span>
              </h1>

              <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                Connect your GitHub App, sync incrementally, and get verified AI
                reviews stamped directly on every pull request.
              </p>
            </div>

            <div className="relative z-10 mt-8 flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href="/sign-in" />}
                className="gap-2"
              >
                Start Reviewing
                <ArrowRight className="size-4" />
              </Button>
              <HankoStamp char="印" className="size-9 text-sm" />
              <Button
                size="lg"
                variant="outline"
                nativeButton={false}
                render={<Link href="/dashboard" />}
                className="bg-background/80 backdrop-blur-xs"
              >
                Open dashboard
              </Button>
            </div>
          </div>

          {/* Code Diff Preview Bento Card */}
          <div className="flex flex-col justify-between overflow-hidden rounded-xl border border-foreground/20 bg-card shadow-xs lg:col-span-4">
            <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-3">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-foreground/25 bg-background px-2.5 py-0.5 text-[11px] font-semibold">
                <HankoStamp char="印" className="size-4 text-[9px]" />
                MergeStamp
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">
                👀 PR #42 · updated in-place
              </span>
            </div>

            <div className="flex-1 overflow-x-auto bg-background/60 px-3 py-3 font-mono text-[11.5px] leading-6">
              {diffLines.map((line) => (
                <div
                  key={line.num}
                  className={
                    line.type === "add"
                      ? "flex gap-2.5 rounded bg-emerald-500/12 px-1.5 text-emerald-800 dark:text-emerald-300"
                      : line.type === "del"
                        ? "flex gap-2.5 rounded bg-red-500/12 px-1.5 text-red-800 dark:text-red-300"
                        : "flex gap-2.5 px-1.5 text-muted-foreground"
                  }
                >
                  <span className="w-4 shrink-0 select-none text-right opacity-55">
                    {line.num}
                  </span>
                  <span className="whitespace-pre">{line.code}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-border bg-muted/30 px-4 py-2.5 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="size-3.5" />
                Null check &amp; select added
              </span>
              <span className="inline-flex items-center gap-1">
                <GitBranch className="size-3 text-primary" />
                main
              </span>
            </div>
          </div>
        </section>

        {/* Bento Row 2: 4-Step How It Works */}
        <section id="how-it-works" className="pt-2">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                How it works
              </p>
              <h2 className="text-2xl font-bold tracking-tight">
                Start reviewing in 4 simple steps
              </h2>
            </div>
            <span className="text-xs text-muted-foreground">
              Takes about 2 minutes to set up
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {/* Step 01 */}
          <div className="relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-xl border border-foreground/20 bg-card p-6 shadow-xs">
            <ToriiGitMark className="absolute right-3 bottom-2 w-[62px] text-foreground/80" />
            <span className="font-mono text-xs font-medium text-primary">
              01
            </span>
            <div className="max-w-[78%] pt-4">
              <h2 className="text-base font-semibold tracking-tight">
                Connect GitHub App
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Sign in with GitHub and install the app on your personal or org
                repos.
              </p>
            </div>
          </div>

          {/* Step 02 */}
          <div className="relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-xl border border-foreground/20 bg-card p-6 shadow-xs">
            <HankoStamp
              char="鍵"
              className="absolute right-4 top-4 size-7 text-xs opacity-80"
            />
            <span className="font-mono text-xs font-medium text-primary">
              02
            </span>
            <div className="pt-4">
              <h2 className="text-base font-semibold tracking-tight">
                Add your AI key
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Bring your own encrypted key from OpenAI, Claude, Gemini, or
                RapidRouter.
              </p>
            </div>
          </div>

          {/* Step 03 */}
          <div className="relative isolate flex min-h-[168px] flex-col justify-between overflow-hidden rounded-xl border border-foreground/20 bg-card p-6 shadow-xs">
            <div className="bg-seigaiha pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-14 opacity-70" />
            <span className="font-mono text-xs font-medium text-primary">
              03
            </span>
            <div className="pb-4 pt-4">
              <h2 className="text-base font-semibold tracking-tight">
                Sync repository
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Indexes your codebase once and re-syncs only changed files next
                time.
              </p>
            </div>
          </div>

          {/* Step 04 */}
          <div className="relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-xl border border-foreground/20 bg-card p-6 shadow-xs">
            <SakuraCorner className="absolute top-1 right-1 w-[82px] text-foreground" />
            <span className="font-mono text-xs font-medium text-primary">
              04
            </span>
            <div className="max-w-[82%] pt-4">
              <h2 className="text-base font-semibold tracking-tight">
                Open a Pull Request
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Gets an instant 👀 reaction, live comment, and verified AI
                review.
              </p>
            </div>
          </div>
          </div>
        </section>

        {/* Bento Row 3: Severity-Coded Feedback + BYOK Multi-Model AI */}
        <section className="grid gap-4 sm:gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-foreground/20 bg-card p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold tracking-tight">
                Severity-coded feedback
              </h2>
              <span className="text-[11px] font-medium text-muted-foreground">
                Zero noise
              </span>
            </div>
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center gap-3 rounded-lg border border-red-500/30 bg-red-500/8 px-3.5 py-2.5 text-xs">
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 font-semibold text-red-700 dark:text-red-300">
                  <AlertOctagon className="size-3" />
                  Issue
                </span>
                <span className="text-foreground/85">
                  Missing ownership check before exposing private repo names.
                </span>
              </div>
              <div className="flex items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs">
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="size-3" />
                  Suggestion
                </span>
                <span className="text-foreground/85">
                  Use explicit select fields to avoid loading unused columns.
                </span>
              </div>
              <div className="flex items-center gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/8 px-3.5 py-2.5 text-xs">
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="size-3" />
                  Good
                </span>
                <span className="text-foreground/85">
                  Clean null guard prevents runtime crashes on missing records.
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-foreground/20 bg-card p-6 shadow-xs">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                BYOK Multi-Model AI
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Bring your own encrypted API key and choose your preferred model
                and thinking power.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {providers.map((provider) => (
                  <span
                    key={provider}
                    className="rounded-md border border-foreground/20 bg-background px-3 py-1.5 text-xs font-medium text-foreground shadow-2xs"
                  >
                    {provider}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Encrypted with AES-256-GCM
              </span>
              <span className="font-mono">Low · Medium · High · Max</span>
            </div>
          </div>
        </section>

        {/* Bento Row 4: Compact Features Grid */}
        <section id="features" className="pt-4">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                Capabilities
              </p>
              <h2 className="text-2xl font-bold tracking-tight">
                Built for focused engineering teams
              </h2>
            </div>
            <Link
              href="/sign-in"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Get started
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <CardSpotlight
                key={feature.title}
                className="group border-foreground/15 bg-card p-5 transition-colors hover:border-primary/50"
              >
                <div className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background text-primary transition-colors group-hover:border-primary/30 group-hover:bg-primary/10">
                  <feature.icon className="size-4" />
                </div>
                <h3 className="mt-3.5 text-sm font-semibold">
                  {feature.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </CardSpotlight>
            ))}
          </div>
        </section>

        {/* Bento Row 5: Plans & Usage Limits */}
        <section id="plans" className="pt-4">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                Plans
              </p>
              <h2 className="text-2xl font-bold tracking-tight">
                Simple BYOK pricing
              </h2>
            </div>
            <span className="text-xs text-muted-foreground">
              Bring your own API key — no token markup
            </span>
          </div>

          <div className="rounded-xl border border-foreground/20 bg-card p-6 shadow-xs sm:p-7">
            <div className="grid gap-6 md:grid-cols-12 md:items-center">
              <div className="md:col-span-4">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-lg font-semibold tracking-tight">Free</h3>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    Available now
                  </span>
                </div>
                <p className="mt-2 text-4xl font-bold tracking-tight">
                  $0
                  <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                    / month
                  </span>
                </p>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Bring your own API key — no token markup.
                </p>
              </div>

              <ul className="grid gap-2.5 text-xs text-muted-foreground sm:grid-cols-2 md:col-span-5">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                  <span>
                    <strong className="text-foreground">2</strong> synced
                    repositories
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                  <span>
                    <strong className="text-foreground">20</strong> AI PR
                    reviews / rolling 30 days
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                  <span>Incremental sync &amp; structured output</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                  <span>Encrypted BYOK key &amp; review history</span>
                </li>
              </ul>

              <div className="md:col-span-3 md:flex md:justify-end">
                <Button
                  size="default"
                  nativeButton={false}
                  render={<Link href="/sign-in" />}
                  className="w-full gap-2 md:w-auto"
                >
                  Start free
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA Bento Card */}
        <section className="pt-2">
          <div className="relative isolate overflow-hidden rounded-xl border border-foreground/20 bg-gradient-to-br from-primary/10 via-card to-brand-gold/10 p-8 text-center sm:p-12">
            <BackgroundBeams className="opacity-35" />
            <div className="bg-seigaiha pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-24 opacity-60 [mask-image:linear-gradient(to_top,#000_0%,transparent_100%)]" />
            <div className="relative z-10">
              <h2 className="mx-auto max-w-2xl text-2xl font-bold tracking-tight sm:text-3xl">
                Ready to catch bugs before they merge?
              </h2>
              <p className="mx-auto mt-2.5 max-w-lg text-sm text-muted-foreground">
                Sign in with GitHub, sync your repository, and let AI review
                every pull request with real codebase context.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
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
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-6 border-t border-border bg-card/50 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Image
              src="/mergestamp-logo.png"
              alt="MergeStamp"
              width={22}
              height={22}
              className="rounded-sm border border-border"
            />
            <span className="font-semibold text-foreground">
              MergeStamp
            </span>
            <HankoStamp char="印" className="px-1 py-0.5 text-[10px]" />
            <span>· Reviewed &amp; stamped before merge</span>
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
              href="/dashboard/history"
              className="transition-colors hover:text-foreground"
            >
              History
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
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
