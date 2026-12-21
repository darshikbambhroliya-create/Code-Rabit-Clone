import { inngest } from "@/app/inngest/client";
import { prisma } from "@/utils/db";
import { getPullRequestFiles } from "./pr-files";
import { chunkPrFiles } from "./chunkcode";
import { generateReviewFunction } from "../ai/generateReview";
import { postPrComment } from "../ai/postPrComment";

import { hasUserByokKey } from "../ai/resolve-model";
import { getUserByInstallationId } from "../github/action/installation";

import { checkReviewQuota } from "../repo-sync/server/quota";
import { buildRepoNamespace } from "../repo-sync/server/RepoSyncFunction";
import {
  buildPrNameSpace,
  saveChunksToPineCone,
  searchPRcontext,
} from "./vector";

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

      await step.run("mark-failed", async () => {
        await prisma.pull_request.update({
          where: { id: pullRequestId },
          data: { Status: "failed" },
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
      });

      return {
        PullRequestId,
        status: "skipped",
        reason: "repo_not_synced",
      };
    }


    const reviewQuota = await step.run("check-review-quota", async () => {
      return checkReviewQuota(PullRequest.installationId);
    });

    if (!reviewQuota.allowed) {
      await step.run("mark-skipped-review-limit", async () => {
        await prisma.pull_request.update({
          where: { id: PullRequestId },
          data: {
            Status: "failed",
            reviewComment: reviewQuota.reason,
          },
        });
      });

      return {
        PullRequestId,
        status: "skipped",
        reason: reviewQuota.reason,
      };

    const ownerUserId = await step.run("get-owner-user", async () => {
      return getUserByInstallationId(PullRequest.installationId);
    });

    // Users with their own API key (BYOK) get unlimited PR reviews
    const usesOwnKey = await step.run("check-byok-key", async () => {
      if (!ownerUserId) {
        return false;
      }
      return hasUserByokKey(ownerUserId);
    });

    if (!usesOwnKey) {
      const reviewQuota = await step.run("check-review-quota", async () => {
        return checkReviewQuota(PullRequest.installationId);
      });

      if (!reviewQuota.allowed) {
        await step.run("mark-skipped-review-limit", async () => {
          await prisma.pull_request.update({
            where: { id: PullRequestId },
            data: {
              Status: "failed",
              reviewComment: reviewQuota.reason,
            },
          });
        });

        return {
          PullRequestId,
          status: "skipped",
          reason: reviewQuota.reason,
        };
      }    }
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
    const prNamespace = await buildPrNameSpace(
      PullRequest.repoFullName,
      PullRequest.prNumber
    );
    const repoNamespace = buildRepoNamespace(PullRequest.repoFullName);

    await step.run("save-vectors-to-pinecone", async () => {
      await saveChunksToPineCone(prNamespace, chunks);
    });

    const changedFiles = Array.from(
      new Set(chunks.map((chunk) => chunk.filePath))
    );
    const searchQuery = `${PullRequest.title}\n${changedFiles.join("\n")}\n${chunks[0]?.text ?? ""}`;

    const repoContextSnippets = await step.run(
      "fetch-repo-context",
      async () => {
        return searchPRcontext(repoNamespace, searchQuery);
      }
    );

    const contextSnippets = await step.run("fetch-pr-context", async () => {
      return searchPRcontext(prNamespace, searchQuery);
    });

    const review = await step.run("generate-ai-comment", async () => {
      return generateReviewFunction({
        userId: ownerUserId ?? undefined,
        repoFullName: PullRequest.repoFullName,
        title: PullRequest.title,
        chunks,
        contextSnippets,
        repoContextSnippets,
      });
    });
    await step.run("post-pr-comment", async () => {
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
    });
    return { PullRequestId, review, status: "reviewed" };
  }
);
