"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import {
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  GitPullRequest,
  LogOut,
  Monitor,
  Moon,
  Palette,
  ShieldCheck,
  Sparkles,
  Sun,
  Unplug,
  User as UserIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AiConfigCard } from "@/features/ai/components/AiConfigCard";
import type { PublicUserAiConfig } from "@/features/ai/providers";
import { SIGN_IN_PATH } from "@/features/auth/utils";
import {
  statusBadge,
  statusButtonClass,
} from "@/features/dashboard/component/status-style";
import type { GithubInstallationStatus } from "@/features/dashboard/lib/type";
import { disconnectGithubApp } from "@/features/github/server";
import { cn } from "@/lib/utils";
import { authClient } from "@/utils/auth-client";

type SettingsViewProps = {
  user: {
    id: string;
    name: string | null;
    email: string;
    emailVerified: boolean;
    image: string | null;
  };
  installation: GithubInstallationStatus;
  installUrl: string;
  aiConfig: PublicUserAiConfig | null;
  usage: {
    syncedRepos: number;
    totalPrs: number;
    reviewedPrs: number;
  };
};

function getInitials(name: string | null, email: string) {
  const source = name?.trim() || email || "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

const themeOptions = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
] as const;

export function SettingsView({
  user,
  installation,
  installUrl,
  aiConfig,
  usage,
}: SettingsViewProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  async function handleSignOut() {
    setIsSigningOut(true);
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push(SIGN_IN_PATH);
        },
        onError: () => {
          setIsSigningOut(false);
        },
      },
    });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Profile Card */}
      <Card className="border-border/70">
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserIcon className="size-4 text-blue-500" />
            <CardTitle className="text-base">Profile</CardTitle>
          </div>
          <CardDescription>
            Your account details synced from your sign-in provider.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="size-14 border border-border/70">
                {user.image ? (
                  <AvatarImage src={user.image} alt={user.name ?? user.email} />
                ) : null}
                <AvatarFallback className="text-sm font-semibold">
                  {getInitials(user.name, user.email)}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0 space-y-1">
                <p className="truncate text-sm font-semibold">
                  {user.name || user.email.split("@")[0]}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {user.emailVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                      <ShieldCheck className="size-3" />
                      Verified
                    </span>
                  ) : null}
                  <Badge variant="secondary" className="text-[11px]">
                    ID: {user.id.slice(0, 8)}...
                  </Badge>
                </div>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              disabled={isSigningOut}
              onClick={handleSignOut}
              className="w-fit gap-2 border-red-500/30 text-red-700 hover:bg-red-500/10 hover:text-red-700 dark:text-red-400"
            >
              <LogOut className="size-3.5" />
              {isSigningOut ? "Signing out..." : "Sign out"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Appearance Card */}
      <Card className="border-border/70">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Palette className="size-4 text-purple-500" />
            <CardTitle className="text-base">Appearance</CardTitle>
          </div>
          <CardDescription>
            Choose how the dashboard looks on your device.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-3 gap-3 sm:max-w-md">
            {themeOptions.map((option) => {
              const Icon = option.icon;
              const isActive = mounted && theme === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setTheme(option.id)}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-xl border p-3 text-xs font-medium transition-all",
                    isActive
                      ? "border-blue-500/60 bg-blue-500/10 text-blue-700 shadow-xs dark:text-blue-300"
                      : "border-border/70 bg-muted/20 text-muted-foreground hover:border-border hover:bg-muted/50 hover:text-foreground"
                  )}
                >
                  <Icon className="size-4" />
                  {option.label}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* GitHub Integration Card */}
      <Card
        className={cn(
          "border-border/70",
          installation.connected && "border-emerald-500/30"
        )}
      >
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <FolderGit2 className="size-4 text-emerald-500" />
                <CardTitle className="text-base">GitHub App</CardTitle>
              </div>
              <CardDescription className="mt-1">
                Manage the GitHub App installation used to sync code and post PR
                reviews.
              </CardDescription>
            </div>

            <span
              className={statusBadge(
                installation.connected ? "success" : "neutral"
              )}
            >
              {installation.connected ? "Connected" : "Not connected"}
            </span>
          </div>
        </CardHeader>

        <CardContent>
          {installation.connected ? (
            <div className="space-y-1 text-xs text-muted-foreground">
              <p>
                Installed for{" "}
                <strong className="text-foreground">
                  @{installation.accountLogin ?? "GitHub account"}
                </strong>
                .
              </p>
              {installation.installedAt ? (
                <p>
                  Connected{" "}
                  {formatDistanceToNow(new Date(installation.installedAt), {
                    addSuffix: true,
                  })}
                  .
                </p>
              ) : null}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No GitHub App installation is connected to your account yet.
            </p>
          )}
        </CardContent>

        <CardFooter className="flex flex-wrap items-center gap-3">
          {installation.connected ? (
            <>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href="/dashboard/Repos" />}
              >
                Manage repositories
              </Button>

              <form action={disconnectGithubApp}>
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  className={statusButtonClass.danger}
                >
                  <Unplug className="size-3.5" />
                  Disconnect
                </Button>
              </form>
            </>
          ) : (
            <Button
              size="sm"
              nativeButton={false}
              render={
                <a
                  href={installUrl}
                  className={cn(
                    "inline-flex items-center gap-2",
                    statusButtonClass.success
                  )}
                />
              }
              className={statusButtonClass.success}
            >
              Install GitHub App
              <ExternalLink className="size-3.5" />
            </Button>
          )}
        </CardFooter>
      </Card>

      {/* Real Encrypted BYOK AI Configuration */}
      <AiConfigCard initialConfig={aiConfig} />

      {/* Usage Card */}
      <Card className="border-border/70">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-amber-500" />
                <CardTitle className="text-base">Usage Snapshot</CardTitle>
              </div>
              <CardDescription className="mt-1">
                Snapshot of your synced repositories and PR reviews.
              </CardDescription>
            </div>

            <span className={statusBadge(aiConfig ? "success" : "neutral")}>
              {aiConfig ? "Unlimited reviews (BYOK)" : "Free plan"}
            </span>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <FolderGit2 className="size-3.5 text-blue-500" />
                Synced repos
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums">
                {usage.syncedRepos}
              </p>
            </div>

            <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <GitPullRequest className="size-3.5 text-purple-500" />
                Tracked PRs
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums">
                {usage.totalPrs}
              </p>
            </div>

            <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                PRs reviewed
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums">
                {usage.reviewedPrs}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
