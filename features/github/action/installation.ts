import type { GithubInstallationStatus } from "@/features/dashboard/lib/type";
import { prisma } from "@/utils/db";
import { getGithubApp } from "../utils/github-app";
import { getSession } from "better-auth/api";
import { getServerSession } from "@/features/auth/actions";
import { SIGN_IN_PATH } from "@/features/auth/utils";
import { redirect } from "next/navigation";
import { NavBar } from "@/features/dashboard/component/app-siderbar";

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

export async function getInstallationStatus(userId: string) {
  const installation = await prisma.githubInstallation.findUnique({
    where: { userId },
  });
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

  await app.octokit.request("DELETE /app/installations/{installation_id}", {
    installation_id: installation.installationId,
  });
  await prisma.githubInstallation.delete({
    where: { userId },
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
  const user = await prisma.githubInstallation.findFirst({
    where: {
      userId,
    },
    select: { installationId: true },
  });
  if (!user) {
    return null;
  }
  return user.installationId;
}
