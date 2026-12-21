import { inngest } from "@/app/inngest/client";
import { getGithubApp } from "@/features/github/utils/github-app";
import type { CodeChunk } from "@/features/review/types/review";
import { prisma } from "@/utils/db";
import { getPineconeIndex } from "@/utils/pinecone";
import { FREE_MAX_CHUNKS, getChunksUsedByOtherRepos } from "./quota";

const MAX_FILES = 200;
const MAX_FILE_SIZE = 100_000;
const MAX_CHUNK_LINES = 80;
const FILE_BATCH_SIZE = 10;
const PINECONE_BATCH_SIZE = 96;

const ALLOWED_EXTENSIONS = [
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".py",
  ".go",
  ".rb",
  ".rs",
  ".java",
  ".kt",
  ".swift",
  ".c",
  ".h",
  ".cpp",
  ".cs",
  ".php",
  ".sql",
  ".prisma",
  ".css",
  ".json",
  ".yml",
  ".yaml",
  ".md",
];

const SKIPPED_DIRS = [
  "node_modules",
  ".next",
  ".git",
  "dist",
  "build",
  "out",
  "coverage",
  "vendor",
  "generated",
];

const SKIPPED_FILES = [
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  ".min.js",
  ".min.css",
  ".map",
  ".d.ts",
];

type RepoFile = {
  path: string;
  sha: string;
};

export function buildRepoNamespace(repoFullName: string) {
  return `${repoFullName.replace("/", "--")}--codebase`;
}

function buildChunkId(filePath: string, part: number) {
  return `codebase--${filePath}--part-${part}`;
}

function isSkippedFile(path: string, size?: number) {
  if (size && size > MAX_FILE_SIZE) {
    return true;
  }

  const parts = path.split("/");
  if (parts.slice(0, -1).some((part) => SKIPPED_DIRS.includes(part))) {
    return true;
  }

  const lowerPath = path.toLowerCase();
  return SKIPPED_FILES.some((item) => lowerPath.endsWith(item));
}

function isAllowedFile(path: string, size?: number) {
  if (isSkippedFile(path, size)) {
    return false;
  }

  const lowerPath = path.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lowerPath.endsWith(ext));
}

function chunkCode(filePath: string, content: string): CodeChunk[] {
  const lines = content.split("\n");
  const chunks: CodeChunk[] = [];

  for (let start = 0; start < lines.length; start += MAX_CHUNK_LINES) {
    const part = start / MAX_CHUNK_LINES;
    const text = lines.slice(start, start + MAX_CHUNK_LINES).join("\n").trim();

    if (!text) {
      continue;
    }

    chunks.push({
      id: buildChunkId(filePath, part),
      filePath,
      text,
    });
  }

  return chunks;
}

async function getRepoFiles(
  installationId: number,
  repoFullName: string,
  branch: string
): Promise<RepoFile[]> {
  const app = getGithubApp();
  const octokit = await app.getInstallationOctokit(installationId);
  const [owner, repo] = repoFullName.split("/");

  const { data } = await octokit.request(
    "GET /repos/{owner}/{repo}/git/trees/{tree_sha}",
    {
      owner,
      repo,
      tree_sha: branch,
      recursive: "1",
    }
  );

  const allowedFiles: RepoFile[] = [];

  for (const item of data.tree) {
    if (item.type !== "blob" || !item.path || !item.sha) {
      continue;
    }

    if (!isAllowedFile(item.path, item.size)) {
      continue;
    }

    allowedFiles.push({ path: item.path, sha: item.sha });

    if (allowedFiles.length >= MAX_FILES) {
      break;
    }
  }

  return allowedFiles;
}

async function saveChunksToPinecone(
  chunks: CodeChunk[],
  repoFullName: string,
  branch: string,
  namespace: string
) {
  if (chunks.length === 0) {
    return;
  }

  const index = getPineconeIndex(namespace);

  for (
    let start = 0;
    start < chunks.length;
    start += PINECONE_BATCH_SIZE
  ) {
    const batch = chunks.slice(
      start,
      start + PINECONE_BATCH_SIZE
    );

    await index.documents.upsert({
      documents: batch.map((chunk) => ({
        _id: chunk.id,


        chunk_text: chunk.text,

        filePath: chunk.filePath,
        repoFullName,
        branch,
      })),
    });
  }
}

export async function getRepoSyncStatuses(repoFullNames: string[]) {
  const syncs = await prisma.repoSync.findMany({
    where: { repoFullName: { in: repoFullNames } },
    select: { repoFullName: true, status: true },
  });

  const statusByRepo: Record<string, string> = {};

  for (const sync of syncs) {
    statusByRepo[sync.repoFullName] = sync.status;
  }

  return statusByRepo;
}

export async function triggerRepoSync(
  installationId: number,
  repoFullName: string,
  branch: string
) {
  const existing = await prisma.repoSync.findUnique({
    where: { repoFullName },
    select: { status: true },
  });

  if (existing?.status === "pending" || existing?.status === "syncing") {
    throw new Error("A sync is already running for this repository.");
  }

  const repoSync = await prisma.repoSync.upsert({
    where: { repoFullName },
    create: { installationId, repoFullName, branch, status: "pending" },
    update: { installationId, branch, status: "pending" },
  });

  try {
    await inngest.send({
      name: "repo/sync.requested",
      data: { repoSyncId: repoSync.id },
    });
  } catch (error) {
    // Don't leave the row stuck in "pending" if Inngest rejects the event
    await prisma.repoSync.update({
      where: { id: repoSync.id },
      data: { status: "failed" },
    });
    throw error;
  }

  return repoSync;
}

export const RepoSyncFunction = inngest.createFunction(
  {
    id: "sync-repo-codebase",
    concurrency: {
      key: "event.data.repoSyncId",
      limit: 1,
    },
    triggers: {
      event: "repo/sync.requested",
    },
    cancelOn:[
      {
        event: "repo/sync.cancelled",
        if: "async.data.repoSyncId == event.data.repoSyncId",
      },
    ],
    onFailure: async ({ event, step }) => {
      const originalEvent = event.data.event as {
        data?: { repoSyncId?: string };
      };
    
      const repoSyncId = originalEvent?.data?.repoSyncId;

      if (!repoSyncId) {
        return;
      }

      await step.run("mark-failed", async () => {
        await prisma.repoSync.update({
          where: { id: repoSyncId },
          data: { status: "failed" },
        });
      });
    },
  },
  async ({ event, step }) => {
    const repoSyncId = event.data.repoSyncId as string;

    const repoSync = await step.run("mark-syncing", async () => {
      return prisma.repoSync.update({
        where: { id: repoSyncId },
        data: { status: "syncing" },
      });
    });

    const namespace = buildRepoNamespace(repoSync.repoFullName);

    const remainingChunks = await step.run("check-chunk-budget", async () => {
      const otherChunks = await getChunksUsedByOtherRepos(
        repoSync.installationId,
        repoSync.repoFullName
      );
      return Math.max(0, FREE_MAX_CHUNKS - otherChunks);
    });

    if (remainingChunks <= 0) {
      await step.run("mark-failed-chunk-limit", async () => {
        await prisma.repoSync.update({
          where: { id: repoSyncId },
          data: { status: "failed" },
        });
      });

      return {
        repoSyncId,
        namespace,
        fileCount: 0,
        chunkCount: 0,
        status: "failed",
        reason: `Vector limit reached (${FREE_MAX_CHUNKS} chunks). Unsync a repo to free space.`,
      };
    }

    const allowedFiles = await step.run("fetch-repo-files", async () => {
      return getRepoFiles(
        repoSync.installationId,
        repoSync.repoFullName,
        repoSync.branch
      );
    });

    // Overwrite entire namespace and reset chunkCount immediately so failed mid-syncs don't hold phantom quota
    await step.run("clear-namespace", async () => {
      const index = getPineconeIndex(namespace);

      try {
        await index.documents.delete({ deleteAll: true });
      } catch (error) {
        const status =
          error && typeof error === "object" && "status" in error
            ? error.status
            : undefined;
        if (status !== 404) {
          throw error;
        }
      }

      await prisma.repoSync.update({
        where: { id: repoSyncId },
        data: { chunkCount: 0 },
      });
    });

    let chunkCount = 0;
    let truncated = false;

    for (let start = 0; start < allowedFiles.length; start += FILE_BATCH_SIZE) {
      const chunksLeft = remainingChunks - chunkCount;
      if (chunksLeft <= 0) {
        truncated = true;
        break;
      }

      const batch = allowedFiles.slice(start, start + FILE_BATCH_SIZE);
      const batchNumber = start / FILE_BATCH_SIZE + 1;

      const batchResult = await step.run(
        `index-batch-${batchNumber}`,
        async () => {
          const app = getGithubApp();
          const octokit = await app.getInstallationOctokit(
            repoSync.installationId
          );
          const [owner, repo] = repoSync.repoFullName.split("/");
          const chunks: CodeChunk[] = [];

          for (const file of batch) {
            const { data } = await octokit.request(
              "GET /repos/{owner}/{repo}/git/blobs/{file_sha}",
              { owner, repo, file_sha: file.sha }
            );

            if (!data.content || data.encoding !== "base64") {
              continue;
            }

            const buffer = Buffer.from(data.content, "base64");
            if (buffer.includes(0)) {
              continue;
            }

            chunks.push(...chunkCode(file.path, buffer.toString("utf8")));
          }

          if (chunks.length === 0) {
            return { saved: 0, hitLimit: false };
          }

          const hitLimit = chunks.length > chunksLeft;
          const chunksToSave = hitLimit ? chunks.slice(0, chunksLeft) : chunks;

          await saveChunksToPinecone(
            chunksToSave,
            repoSync.repoFullName,
            repoSync.branch,
            namespace
          );

          return { saved: chunksToSave.length, hitLimit };
        }
      );

      chunkCount += batchResult.saved;
      if (batchResult.hitLimit) {
        truncated = true;
        break;
      }
    }

    await step.run("mark-synced", async () => {
      await prisma.repoSync.update({
        where: { id: repoSyncId },
        data: {
          status: "synced",
          chunkCount,
          syncedAt: new Date(),
        },
      });
    });

    return {
      repoSyncId,
      namespace,
      fileCount: allowedFiles.length,
      chunkCount,
      truncated,
      status: "synced",
    };
  }
);

