import Link from "next/link";
import { Suspense } from "react";
import { GitPullRequest } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireAuth } from "@/features/auth/actions";
import { DashboardHeader } from "@/features/dashboard/component/dashboardHeader";
import { getUserInstallationId } from "@/features/github/action/installation";
import { PullRequestList } from "@/features/review/components/PullRequestList";
import { getPullRequestHistory } from "@/features/review/server/pull-requests";

function DisconnectedGithub() {
  return (
    <Card className="mt-6 max-w-xl border-dashed bg-muted/20">
      <CardHeader>
        <div className="mb-2 flex size-10 items-center justify-center rounded-lg border bg-background">
          <GitPullRequest className="size-5 text-muted-foreground" />
        </div>
        <CardTitle>GitHub App not connected</CardTitle>
        <CardDescription>
          Connect your GitHub App to view pull request review history.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">
          Once installed, pull requests opened on your repositories and their AI
          reviews will appear here.
        </p>
      </CardContent>
      <CardFooter>
        <Button
          nativeButton={false}
          render={<Link href="/dashboard/GithubApp" />}
        >
          Connect GitHub App
        </Button>
      </CardFooter>
    </Card>
  );
}

async function DashboardPullRequests() {
  const session = await requireAuth();
  const installationId = await getUserInstallationId(session.user.id);

  if (!installationId) {
    return <DisconnectedGithub />;
  }

  const pullRequests = await getPullRequestHistory(installationId);

  return (
    <div className="pt-6">
      <PullRequestList pullRequests={pullRequests} />
    </div>
  );
}

function PullRequestsSkeleton() {
  return (
    <div className="space-y-4 pt-6">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="h-36 animate-pulse rounded-xl border border-border/60 bg-muted/40"
        />
      ))}
    </div>
  );
}

export default function PullRequestsPage() {
  return (
    <>
      <DashboardHeader
        title="Pull Requests"
        description="Review history grouped by repository."
      />

      <Suspense fallback={<PullRequestsSkeleton />}>
        <DashboardPullRequests />
      </Suspense>
    </>
  );
}
