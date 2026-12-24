import { cache } from "react";
import type { GithubInstallationStatus } from "@/features/dashboard/lib/type";
import { recordActivity } from "@/features/history/server/log";
import { prisma } from "@/utils/db";
import { getGithubApp } from "../utils/github-app";
import type { PullRequestWebhookPayload } from "../server/webhookhandler";
import { inngest } from "@/app/inngest/client";

export function getAccountLogin(
  account: { login?: string; slug?: string } | null | undefined
): string | null {
  if (!account) {
    return null;
  }
  if ("login" in account && account.login) {
    return account.login;
  }
  if (account.slug) {
    return account.slug;
  }
  return null;
}

function buildDisconnectStatus(): GithubInstallationStatus {
  return { connected: false, accountLogin: null, installedAt: null };
}

// Deduplicate github_installation lookups within one request (e.g. Overview & Settings)
const findInstallationByUser = cache(async (userId: string) => {
  return prisma.githubInstallation.findUnique({
    where: { userId },
    select: {
      installationId: true,
      accountLogin: true,
      createdAt: true,
    },
  });
});

export async function getInstallationStatus(userId: string) {
  const installation = await findInstallationByUser(userId);
  if (!installation) {
    return buildDisconnectStatus();
  }
  return {
    connected: true,
    accountLogin: installation.accountLogin,
    installedAt: installation.createdAt.toISOString(),
  };
}

export async function saveInstallation(userId: string, installationId: number) {
  const app = getGithubApp();
  const { data } = await app.octokit.request(
    "GET /app/installations/{installation_id}",
    { installation_id: installationId }
  );
  const accountLogin = getAccountLogin(data.account);

  await prisma.githubInstallation.upsert({
    where: { userId },
    create: {
      userId,
      installationId,
      accountLogin,
      accountType: data.target_type ?? null,
    },
    update: {
      installationId,
      accountLogin,
      accountType: data.target_type ?? null,
    },
  });

  await recordActivity({
    userId,
    installationId,
    category: "github",
    action: "connected",
    status: "success",
    target: accountLogin ? `@${accountLogin}` : "GitHub App",
    summary: "Connected GitHub App installation.",
  });

  // Re-link previously synced repos & PR history to the new installationId
  // so disconnecting and reconnecting doesn't wipe a user's synced state.
  try {
    const octokit = await app.getInstallationOctokit(installationId);
    const repoFullNames = await octokit.paginate(
      "GET /installation/repositories",
      { per_page: 100 },
      (response) => response.data.map((repo) => repo.full_name)
    );

    if (repoFullNames.length > 0) {
      await Promise.all([
        prisma.repoSync.updateMany({
          where: {
            repoFullName: { in: repoFullNames },
            installationId: { not: installationId },
          },
          data: { installationId },
        }),
        prisma.pull_request.updateMany({
          where: {
            repoFullName: { in: repoFullNames },
            installationId: { not: installationId },
          },
          data: { installationId },
        }),
      ]);
    }
  } catch (error) {
    console.warn("Could not re-link repos to new installationId:", error);
  }
}

export async function deleteInstallation(userId: string) {
  const installation = await prisma.githubInstallation.findUnique({
    where: {
      userId,
    },
  });
  if (!installation) {
    return;
  }

  const app = getGithubApp();

  try {
    await app.octokit.request("DELETE /app/installations/{installation_id}", {
      installation_id: installation.installationId,
    });
  } catch (error) {
    // Ignore 404 when already uninstalled on GitHub or owned by another app (e.g. dev vs. prod)
    const status =
      typeof error === "object" && error !== null && "status" in error
        ? (error as { status?: number }).status
        : undefined;
    if (status !== 404) {
      throw error;
    }
  }

  await prisma.githubInstallation.delete({
    where: { userId },
  });

  await recordActivity({
    userId,
    installationId: installation.installationId,
    category: "github",
    action: "disconnected",
    status: "warning",
    target: installation.accountLogin
      ? `@${installation.accountLogin}`
      : "GitHub App",
    summary: "Disconnected GitHub App installation.",
  });
}

export async function getUserByInstallationId(installationId: number) {
  const user = await prisma.githubInstallation.findFirst({
    where: {
      installationId,
    },
    select: { userId: true },
  });
  if (!user) {
    return null;
  }
  return user.userId;
}

export async function getUserInstallationId(userId: string) {
  const installation = await findInstallationByUser(userId);
  return installation?.installationId ?? null;
}

function getAuthorLogin(user: { login: string } | null): string | null {
  if (!user) {
    return null;
  }
  return user.login;
}

export async function savePullRequest(event: PullRequestWebhookPayload) {
  const repoName = event.repository.full_name;
  const prNumber = event.pull_request.number;

  const pr = await prisma.pull_request.upsert({
    where: {
      repoFullName_prNumber: {
        repoFullName: repoName,
        prNumber,
      },
    },
    create: {
      installationId: event.installation.id,
      repoFullName: repoName,
      prNumber,
      title: event.pull_request.title,
      authorLogin: getAuthorLogin(event.pull_request.user),
      headSha: event.pull_request.head.sha,
      baseBranch: event.pull_request.base.ref,
      Status: "pending",
    },

    update: {
      title: event.pull_request.title,
      authorLogin: getAuthorLogin(event.pull_request.user),
      headSha: event.pull_request.head.sha,
      baseBranch: event.pull_request.base.ref,
      Status: "pending",
    },
  });

  await inngest.send({
    name: "github/pr-receive",
    data: {
      PullRequestId: pr.id,
    },
  });

  return pr;
}
