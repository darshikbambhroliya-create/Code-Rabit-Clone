import { inngest } from "@/app/inngest/client";
import { prisma } from "@/utils/db";
import { getPullRequestFiles } from "./pr-files";
import { chunkPrFiles } from "./chunkcode";
import { generateReviewFunction } from "../ai/generateReview";
import { postPrComment } from "../ai/postPrComment";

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
    //TODO:"Pr namespace for diff and saved in pinecone"
    await step.sleep("plz wait", "10s");

    //repo context snippet
    const review = await step.run("generate-ai-comment", async () => {
      return generateReviewFunction({
        repoFullName: PullRequest.repoFullName,
        title: PullRequest.title,
        chunks,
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
