"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  GitPullRequest,
  ShieldCheck,
} from "lucide-react";
import { GithubLogo, Plugs } from "phosphor-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  statusBadge,
  statusButtonClass,
} from "@/features/dashboard/component/status-style";
import type { GithubInstallationStatus } from "@/features/dashboard/lib/type";
import { cn } from "@/lib/utils";
import { disconnectGithubApp } from "../server";
import { getGithubInstallationUrl } from "../utils/github-app";

type Props = {
  userId: string;
  installation: GithubInstallationStatus;
};

const permissions = [
  {
    icon: FolderGit2,
    title: "Read selected repositories",
    description: "Sync code from the repos you choose to enable AI context.",
  },
  {
    icon: GitPullRequest,
    title: "Receive pull request events",
    description: "Automatically review PRs opened or updated on synced repos.",
  },
  {
    icon: ShieldCheck,
    title: "Post review comments & manage PRs",
    description:
      "Leave structured feedback on GitHub and close or reopen PRs from here.",
  },
];

export function GithubConnectCard({ userId, installation }: Props) {
  const { connected, accountLogin, installedAt } = installation;
  const [confirmOpen, setConfirmOpen] = useState(false);

  const installUrl = getGithubInstallationUrl(userId);

  return (
    <div className="mx-auto max-w-3xl space-y-6 pt-6">
      <Card
        className={cn(
          "overflow-hidden border-border/70 transition-colors",
          connected && "border-emerald-500/35"
        )}
      >
        <div
          className={cn(
            "h-1 w-full",
            connected
              ? "bg-gradient-to-r from-emerald-500 via-teal-400 to-blue-500"
              : "bg-gradient-to-r from-blue-500/40 via-primary/40 to-transparent"
          )}
        />

        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span
                className={cn(
                  "flex size-12 items-center justify-center rounded-xl border shadow-xs",
                  connected
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-border/70 bg-muted/50 text-foreground"
                )}
              >
                <GithubLogo className="size-6" weight="fill" />
              </span>

              <div>
                <CardTitle className="text-lg font-semibold">
                  GitHub App
                </CardTitle>
                <CardDescription className="mt-0.5">
                  Connect your GitHub account to sync repositories and automate
                  PR reviews.
                </CardDescription>
              </div>
            </div>

            <span className={statusBadge(connected ? "success" : "neutral")}>
              {connected ? "Connected" : "Not connected"}
            </span>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {connected ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="text-sm">
                  <p className="font-medium text-foreground">
                    Installed for{" "}
                    <span className="font-mono font-semibold">
                      @{accountLogin || "GitHub account"}
                    </span>
                  </p>
                  {installedAt ? (
                    <p className="text-xs text-muted-foreground">
                      Connected{" "}
                      {formatDistanceToNow(new Date(installedAt), {
                        addSuffix: true,
                      })}
                    </p>
                  ) : null}
                </div>
              </div>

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
                className="gap-1.5 bg-background"
              >
                Manage access
                <ExternalLink className="size-3.5" />
              </Button>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3">
            {permissions.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-border/60 bg-muted/20 p-4"
                >
                  <div className="flex size-8 items-center justify-center rounded-lg border border-border/60 bg-background text-primary">
                    <Icon className="size-4" />
                  </div>
                  <p className="mt-3 text-xs font-semibold text-foreground">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          {connected ? (
            <p className="text-xs text-muted-foreground">
              If you disconnect and reconnect later, your synced repositories
              and review history are automatically restored.
            </p>
          ) : null}
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 bg-muted/15 pt-4">
          {connected ? (
            <>
              <Button
                size="sm"
                nativeButton={false}
                render={<Link href="/dashboard/Repos" />}
                className="gap-1.5"
              >
                <FolderGit2 className="size-3.5" />
                Browse repositories
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmOpen(true)}
                className={cn("gap-1.5", statusButtonClass.danger)}
              >
                <Plugs className="size-4" />
                Disconnect GitHub App
              </Button>
            </>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">
                Takes less than 30 seconds on GitHub.
              </p>
              <Button
                nativeButton={false}
                render={
                  <a
                    href={installUrl}
                    className={cn(
                      "inline-flex items-center justify-center gap-2",
                      statusButtonClass.success
                    )}
                  />
                }
                className={statusButtonClass.success}
              >
                <GithubLogo className="size-4" weight="fill" />
                Install GitHub App
                <ExternalLink className="size-3.5 opacity-85" />
              </Button>
            </>
          )}
        </CardFooter>
      </Card>

      {/* Disconnect confirmation dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Disconnect GitHub App?</DialogTitle>
            <DialogDescription>
              This uninstalls the app from{" "}
              <strong>@{accountLogin || "your GitHub account"}</strong> and
              pauses automatic PR reviews. You can reconnect anytime — your
              synced repos and history will be restored automatically.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmOpen(false)}
            >
              Cancel
            </Button>
            <form action={disconnectGithubApp}>
              <Button
                type="submit"
                variant="destructive"
                size="sm"
                className="gap-1.5"
              >
                <Plugs className="size-4" />
                Disconnect
              </Button>
            </form>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
