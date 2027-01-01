import { inngest } from "@/app/inngest/client";
import { prisma } from "@/utils/db";
import {
  getPullRequestFileContents,
  getPullRequestFiles,
} from "./pr-files";
import { chunkPrFiles } from "./chunkcode";
import { generateReviewFunction } from "../ai/generateReview";
import {
  addPrReaction,
  buildReviewInProgressComment,
  postPrComment,
  updatePrComment,
} from "../ai/postPrComment";
import { getUserByInstallationId } from "../github/action/installation";
import { recordActivity } from "../history/server/log";
import { checkMonthlyReviewQuota } from "../repo-sync/server/quota";
import { buildRepoNamespace } from "../repo-sync/server/RepoSyncFunction";
import { searchRepoContextByFile } from "./vector";

export const ReviewPrRequest = inngest.createFunction(
  {
    id: "review-pull-request",
    triggers: {
      event: "github/pr-receive",
    },
    onFailure: async ({ event, step }) => {
      const originalEvent = event.data.event as {
        data?: { PullRequestId?: string };
      };
      const pullRequestId = originalEvent?.data?.PullRequestId;

      if (!pullRequestId) {
        return;
      }

      // Save only a short, readable failure reason for status monitoring
      const rawError = event.data.error as { message?: string } | undefined;
      const failureReason = (rawError?.message || "PR review failed.")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 240);

      await step.run("mark-failed", async () => {
        const failedPr = await prisma.pull_request.update({
          where: { id: pullRequestId },
          data: {
            Status: "failed",
            reviewComment: failureReason,
          },
          select: { installationId: true, repoFullName: true, prNumber: true },
        });
        const userId = await getUserByInstallationId(failedPr.installationId);
        await recordActivity({
          userId,
          installationId: failedPr.installationId,
          category: "pr",
          action: "failed",
          status: "failed",
          target: `${failedPr.repoFullName}#${failedPr.prNumber}`,
          summary: `PR review failed: ${failureReason}`,
        });
      });
    },
  },
  async ({ event, step }) => {
    const PullRequestId = event.data.PullRequestId;
    const PullRequest = await step.run("mark-processing", async () => {
      return prisma.pull_request.update({
        where: {
          id: PullRequestId,
        },
        data: {
          Status: "processing",
        },
      });
    });

    const isRepoSynced = await step.run("check-repo-synced", async () => {
      const repoSync = await prisma.repoSync.findUnique({
        where: { repoFullName: PullRequest.repoFullName },
        select: { installationId: true, status: true },
      });
      return (
        Boolean(repoSync) &&
        repoSync?.installationId === PullRequest.installationId &&
        repoSync?.status === "synced"
      );
    });

    if (!isRepoSynced) {
      await step.run("mark-skipped-unsynced", async () => {
        await prisma.pull_request.update({
          where: { id: PullRequestId },
          data: {
            Status: "failed",
            reviewComment:
              "Skipped: sync this repository to enable automatic AI PR reviews.",
          },
        });
        const userId = await getUserByInstallationId(PullRequest.installationId);
        await recordActivity({
          userId,
          installationId: PullRequest.installationId,
          category: "pr",
          action: "skipped",
          status: "warning",
          target: `${PullRequest.repoFullName}#${PullRequest.prNumber}`,
          summary: "Skipped: repository is not synced.",
        });
      });

      return {
        PullRequestId,
        status: "skipped",
        reason: "repo_not_synced",
      };
    }

    const ownerUserId = await step.run("get-owner-user", async () => {
      return getUserByInstallationId(PullRequest.installationId);
    });

    const monthlyQuota = await step.run(
      "check-monthly-review-quota",
      async () => {
        return checkMonthlyReviewQuota(PullRequest.installationId);
      }
    );

    if (!monthlyQuota.allowed) {
      await step.run("mark-skipped-monthly-limit", async () => {
        await prisma.pull_request.update({
          where: { id: PullRequestId },
          data: {
            Status: "failed",
            reviewComment: monthlyQuota.reason,
          },
        });
        await recordActivity({
          userId: ownerUserId,
          installationId: PullRequest.installationId,
          category: "pr",
          action: "skipped",
          status: "warning",
          target: `${PullRequest.repoFullName}#${PullRequest.prNumber}`,
          summary: monthlyQuota.reason,
        });
      });

      return {
        PullRequestId,
        status: "skipped",
        reason: "monthly_limit_reached",
      };
    }

    const placeholderCommentId = await step.run(
      "post-review-placeholder",
      async () => {
        try {
          await addPrReaction(
            PullRequest.installationId,
            PullRequest.repoFullName,
            PullRequest.prNumber,
            "eyes"
          );
        } catch {
          // Reactions are decorative — never block review on permission errors
        }

        try {
          return await postPrComment(
            PullRequest.installationId,
            PullRequest.repoFullName,
            PullRequest.prNumber,
            buildReviewInProgressComment()
          );
        } catch {
          return null;
        }
      }
    );

    const chunks = await step.run("breakdown-code", async () => {
      const files = await getPullRequestFiles(
        PullRequest.installationId,
        PullRequest.repoFullName,
        PullRequest.prNumber
      );
      return chunkPrFiles(PullRequest.prNumber, files);
    });
    if (chunks.length === 0) {
      await step.run("marked-review-no-code", async () => {
        if (placeholderCommentId) {
          try {
            await updatePrComment(
              PullRequest.installationId,
              PullRequest.repoFullName,
              placeholderCommentId,
              "**MergeStamp 印** — No reviewable code changes found in this PR."
            );
          } catch {
            // Ignore cleanup failure
          }
        }
        await prisma.pull_request.update({
          where: {
            id: PullRequestId,
          },
          data: {
            Status: "reviewed",
          },
        });
      });
      return { PullRequestId, status: "reviewed", reason: "no code to review" };
    }
    const repoNamespace = buildRepoNamespace(PullRequest.repoFullName);

    const changedFilePaths = Array.from(
      new Set(chunks.map((chunk) => chunk.filePath))
    );

    if (placeholderCommentId) {
      await step.run("update-placeholder-progress", async () => {
        try {
          await updatePrComment(
            PullRequest.installationId,
            PullRequest.repoFullName,
            placeholderCommentId,
            buildReviewInProgressComment(changedFilePaths.length)
          );
        } catch {
          // Progress update is best-effort
        }
      });
    }

    const fullFileContents = await step.run(
      "fetch-full-changed-files",
      async () => {
        try {
          return await getPullRequestFileContents(
            PullRequest.installationId,
            PullRequest.repoFullName,
            PullRequest.prNumber,
            changedFilePaths
          );
        } catch {
          return [];
        }
      }
    );

    const repoContextSnippets = await step.run(
      "fetch-repo-context",
      async () => {
        return searchRepoContextByFile(
          repoNamespace,
          PullRequest.title,
          chunks
        );
      }
    );

    const review = await step.run("generate-ai-comment", async () => {
      return generateReviewFunction({
        userId: ownerUserId ?? undefined,
        repoFullName: PullRequest.repoFullName,
        title: PullRequest.title,
        chunks,
        repoContextSnippets,
        fullFileContents,
      });
    });
    await step.run("post-pr-comment", async () => {
      if (placeholderCommentId) {
        try {
          await updatePrComment(
            PullRequest.installationId,
            PullRequest.repoFullName,
            placeholderCommentId,
            review
          );
          return;
        } catch {
          // Comment may have been deleted on GitHub — fall back to posting a fresh one
        }
      }

      await postPrComment(
        PullRequest.installationId,
        PullRequest.repoFullName,
        PullRequest.prNumber,
        review
      );
    });
    await step.run("marked-as-review", async () => {
      await prisma.pull_request.update({
        where: {
          id: PullRequestId,
        },
        data: {
          Status: "reviewed",
          reviewComment: review,
          reviewAt: new Date(),
        },
      });
      await recordActivity({
        userId: ownerUserId,
        installationId: PullRequest.installationId,
        category: "pr",
        action: "reviewed",
        status: "success",
        target: `${PullRequest.repoFullName}#${PullRequest.prNumber}`,
        summary: "AI review generated and posted on GitHub.",
      });
    });
    return { PullRequestId, review, status: "reviewed" };
  }
);
