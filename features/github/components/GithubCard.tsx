"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { cn } from "@/lib/utils";
import { GithubLogo, Plugs } from "phosphor-react";

import type { GithubInstallationStatus } from "@/features/dashboard/lib/type";

import {
  statusBadge,
  statusButtonClass,
} from "@/features/dashboard/component/status-style";

import { getGithubInstallationUrl } from "../utils/github-app";
import { disconnectGithubApp } from "../server";
import { ExternalLink } from "lucide-react";

type Props = {
  userId: string;
  installation: GithubInstallationStatus;
};

export function GithubConnectCard({ userId, installation }: Props) {
  const { connected, accountLogin } = installation;

  const installUrl = getGithubInstallationUrl(userId);

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <Card
        className={cn(
          "max-w-2xl transition-colors",
          connected ? "border-green-500/30" : "border-border"
        )}>
        {/* Header */}
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center border bg-muted">
                <GithubLogo className="size-5" />
              </span>

              <div>
                <CardTitle>GitHub App</CardTitle>
                <CardDescription>
                  Connect your GitHub account to access repositories.
                </CardDescription>
              </div>
            </div>

            <span className={statusBadge(connected ? "success" : "neutral")}>
              {connected ? "Connected" : "Not connected"}
            </span>
          </div>
        </CardHeader>

        {/* Content */}
        <CardContent>
          {connected ? (
            <p className="text-xs text-muted-foreground">
              Installed for <strong>@{accountLogin || "GitHub account"}</strong>
              . The app can read repositories and post PR reviews.
            </p>
          ) : (
            <ul className="list-inside list-disc space-y-1 text-xs text-muted-foreground">
              <li>Access selected repositories</li>
              <li>Receive pull request webhooks</li>
              <li>Post AI-generated review comments</li>
            </ul>
          )}
        </CardContent>

        {/* Actions */}
        <CardFooter>
          {connected ? (
            <form action={disconnectGithubApp}>
              <Button
                type="submit"
                variant="outline"
                className={statusButtonClass.danger}>
                <Plugs />
                Disconnect GitHub App
              </Button>
            </form>
          ) : (
            <Button
              nativeButton={false}
              render={
                <a
                  href={installUrl}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium",
                    statusButtonClass.success
                  )}
                />
              }
              className={statusButtonClass.success}>
              <GithubLogo />
              Install GitHub App
              <ExternalLink className="size-3 opacity-80" />
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
