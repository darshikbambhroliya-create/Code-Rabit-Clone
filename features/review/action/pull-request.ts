"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "@/features/auth/actions";
import { SIGN_IN_PATH } from "@/features/auth/utils";
import { getUserInstallationId } from "@/features/github/action/installation";
import { getGithubApp } from "@/features/github/utils/github-app";
import { prisma } from "@/utils/db";

export type UpdatePullRequestStateResult =
  | { ok: true; state: "open" | "closed" | "merged" }
  | {
      ok: false;
      code: "branch_deleted" | "permission_denied" | "not_found" | "unknown";
      error: string;
    };

function getGithubErrorStatus(error: unknown): number | undefined {
  if (error && typeof error === "object" && "status" in error) {
    return typeof error.status === "number" ? error.status : undefined;
  }
  return undefined;
}

function getGithubErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "";
}

export async function updatePullRequestState(
  repoFullName: string,
  prNumber: number,
  state: "open" | "closed"
): Promise<UpdatePullRequestStateResult> {
  const session = await getServerSession();
  if (!session) {
    redirect(SIGN_IN_PATH);
  }

  const installationId = await getUserInstallationId(session.user.id);
  if (!installationId) {
    redirect("/dashboard/GithubApp");
  }

  // Ensure this PR belongs to the signed-in user's GitHub App installation
  const prRecord = await prisma.pull_request.findUnique({
    where: {
      repoFullName_prNumber: { repoFullName, prNumber },
    },
    select: { installationId: true },
  });

  if (!prRecord || prRecord.installationId !== installationId) {
    return {
      ok: false,
      code: "not_found",
      error: "Pull request not found for your GitHub installation.",
    };
  }

  const [owner, repo] = repoFullName.split("/");
  if (!owner || !repo) {
    return {
      ok: false,
      code: "unknown",
      error: "Invalid repository name.",
    };
  }

  try {
    const app = getGithubApp();
    const octokit = await app.getInstallationOctokit(installationId);

    const { data } = await octokit.request(
      "PATCH /repos/{owner}/{repo}/pulls/{pull_number}",
      {
        owner,
        repo,
        pull_number: prNumber,
        state,
      }
    );

    revalidatePath("/dashboard/PullRequests");

    return {
      ok: true,
      state: data.merged ? "merged" : (data.state as "open" | "closed"),
    };
  } catch (error) {
    const status = getGithubErrorStatus(error);
    const message = getGithubErrorMessage(error);

    if (
      status === 422 &&
      message.toLowerCase().includes("branch has been deleted")
    ) {
      return {
        ok: false,
        code: "branch_deleted",
        error:
          "This pull request cannot be reopened because its branch has been deleted on GitHub.",
      };
    }

    if (status === 403) {
      return {
        ok: false,
        code: "permission_denied",
        error:
          "GitHub App needs Pull Requests read & write permission to update PR state.",
      };
    }

    if (status === 404) {
      return {
        ok: false,
        code: "not_found",
        error: "This pull request was not found on GitHub.",
      };
    }

    return {
      ok: false,
      code: "unknown",
      error:
        status === 422
          ? "GitHub rejected this state change for the pull request."
          : "Failed to update pull request state on GitHub.",
    };
  }
}
