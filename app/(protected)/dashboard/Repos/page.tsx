import Link from "next/link";
import { Suspense } from "react";
import { FolderGit2 } from "lucide-react";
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
import RepoList from "@/features/repo-sync/components/repolist";
import { SIGN_IN_PATH } from "@/features/auth/utils";
import { redirect, RedirectType } from "next/navigation";

function DisconnectedGithub() {
  return (
    <Card className="mt-6 max-w-xl border-dashed bg-muted/20">
      <CardHeader>
        <div className="mb-2 flex size-10 items-center justify-center rounded-lg border bg-background">
          <FolderGit2 className="size-5 text-muted-foreground" />
        </div>
        <CardTitle>GitHub App not connected</CardTitle>
        <CardDescription>
          Connect your GitHub App to view and manage your repositories.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">
          Once installed, all repositories you grant access to will appear here.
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

async function DashboardRepos() {
  const session = await requireAuth();
  if(!session){
    redirect(SIGN_IN_PATH)
  }
  const installationId = await getUserInstallationId(session.user.id);

  if (!installationId) {
    return <DisconnectedGithub />;
  }

  return (
    <div className="pt-6">
      <RepoList />
    </div>
  );
}

function ReposSkeleton() {
  return (
    <div className="grid gap-4 pt-6 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="h-44 animate-pulse rounded-xl border border-border/60 bg-muted/40"
        />
      ))}
    </div>
  );
}

export default function AllReposPage() {
  return (
    <>
      <DashboardHeader
        title="Repositories"
        description="Browse and manage your connected GitHub repositories."
      />

      <Suspense fallback={<ReposSkeleton />}>
        <DashboardRepos />
      </Suspense>
    </>
  );
}
