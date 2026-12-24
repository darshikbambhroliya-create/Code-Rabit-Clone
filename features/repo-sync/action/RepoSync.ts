"use server";

import { redirect } from "next/navigation";
import { hasUserByokKey } from "@/features/ai/resolve-model";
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
      code:
        | "byok_required"
        | "cooldown"
        | "repo_limit"
        | "already_running"
        | "unknown";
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

  const hasKey = await hasUserByokKey(session.user.id).catch(() => false);
  if (!hasKey) {
    return {
      ok: false,
      code: "byok_required",
      error:
        "Add your own AI API key (Claude, Gemini, OpenAI, or RapidRouter) in Settings before syncing a repository.",
    };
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
    const lower = message.toLowerCase();
    const alreadyRunning = lower.includes("already running");
    const repoLimit = lower.includes("repo slots are used");
    return {
      ok: false,
      code: alreadyRunning
        ? "already_running"
        : repoLimit
          ? "repo_limit"
          : "unknown",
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
