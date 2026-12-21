"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "@/features/auth/actions";
import { SIGN_IN_PATH } from "@/features/auth/utils";
import { checkRepoSyncQuota } from "../server/quota";
import { triggerRepoSync } from "../server/RepoSyncFunction";
import { cancelRepoSync, unsyncRepo } from "../server/repos";
import { getUserInstallationId } from "@/features/github/action/installation";

export type SyncRepoActionResult =
  | { ok: true }
  | {
      ok: false;
      code: "cooldown" | "repo_limit" | "chunk_limit" | "already_running" | "unknown";
      error: string;
    };

export async function SyncRepoCodeBase(
  repoFullName: string,
  branch: string
): Promise<SyncRepoActionResult> {
  const session = await getServerSession();
  if (!session) {
    redirect(SIGN_IN_PATH);
  }

  const installationId = await getUserInstallationId(session.user.id);
  if (!installationId) {
    redirect("/dashboard/GithubApp");
  }

  const quota = await checkRepoSyncQuota(installationId, repoFullName);
  if (!quota.allowed) {
    return {
      ok: false,
      code: quota.code,
      error: quota.reason,
    };
  }

  try {
    await triggerRepoSync(installationId, repoFullName, branch);
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to start repo sync.";
    const alreadyRunning = message.toLowerCase().includes("already running");
    return {
      ok: false,
      code: alreadyRunning ? "already_running" : "unknown",
      error: message,
    };
  }
}

export async function CancelRepoSync(repoFullName: string) {
  const session = await getServerSession();
  if (!session) {
    redirect(SIGN_IN_PATH);
  }

  const installationId = await getUserInstallationId(session.user.id);
  if (!installationId) {
    redirect("/dashboard/GithubApp");
  }

  await cancelRepoSync(installationId, repoFullName);
}

export async function UnsyncRepoAction(
  repoFullName: string
): Promise<{ ok: true; freedChunks: number } | { ok: false; error: string }> {
  const session = await getServerSession();
  if (!session) {
    redirect(SIGN_IN_PATH);
  }

  const installationId = await getUserInstallationId(session.user.id);
  if (!installationId) {
    redirect("/dashboard/GithubApp");
  }

  try {
    const result = await unsyncRepo(installationId, repoFullName);
    return { ok: true, freedChunks: result.freedChunks };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Failed to unsync repository.",
    };
  }
}
