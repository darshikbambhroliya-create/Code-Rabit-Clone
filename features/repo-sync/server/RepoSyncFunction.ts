import { inngest } from "@/app/inngest/client";
import { getUserByInstallationId } from "@/features/github/action/installation";
import { getGithubApp } from "@/features/github/utils/github-app";
import { FREE_MAX_REPOS } from "./quota";
import { recordActivity } from "@/features/history/server/log";
import type { CodeChunk } from "@/features/review/types/review";
import { prisma } from "@/utils/db";
import { getPineconeIndex } from "@/utils/pinecone";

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
  ".html",
  ".htm",
  ".css",
  ".json",
  ".yml",
  ".yaml",
  ".md",
  ".html"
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
  ".agents",
  ".claude",
  ".cursor",
  ".gemini",
  ".windsurf",
  ".vscode",
  ".turbo",
  ".vercel",
  "__pycache__",
  ".venv",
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

function buildFileChunkPrefix(filePath: string) {
  return `codebase--${filePath}--part-`;
}

export function isSkippedFile(path: string, size?: number) {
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

async function getLatestCommitSha(
  installationId: number,
  repoFullName: string,
  branch: string
): Promise<string> {
  const app = getGithubApp();
  const octokit = await app.getInstallationOctokit(installationId);
  const [owner, repo] = repoFullName.split("/");

  const { data } = await octokit.request(
    "GET /repos/{owner}/{repo}/commits/{ref}",
    {
      owner,
      repo,
      ref: branch,
    }
  );

  return data.sha;
}

type IncrementalSyncPlan = {
  filesToUpsert: RepoFile[];
  filesToDelete: string[];
};

async function getIncrementalSyncPlan(
  installationId: number,
  repoFullName: string,
  baseSha: string,
  headSha: string
): Promise<IncrementalSyncPlan | null> {
  const app = getGithubApp();
  const octokit = await app.getInstallationOctokit(installationId);
  const [owner, repo] = repoFullName.split("/");

  try {
    const { data } = await octokit.request(
      "GET /repos/{owner}/{repo}/compare/{basehead}",
      {
        owner,
        repo,
        basehead: `${baseSha}...${headSha}`,
      }
    );

    // Force-push / diverged history or GitHub's ~300-file compare cap → do a full sync
    if (
      data.status === "diverged" ||
      !data.files ||
      data.files.length >= 250
    ) {
      return null;
    }

    const filesToUpsert: RepoFile[] = [];
    const filesToDelete = new Set<string>();

    for (const file of data.files) {
      if (file.status === "removed") {
        filesToDelete.add(file.filename);
        continue;
      }

      if (file.status === "renamed" && file.previous_filename) {
        filesToDelete.add(file.previous_filename);
      }

      if (isAllowedFile(file.filename) && file.sha) {
        // Delete existing chunks for this file too so shrinking a file leaves no stale parts
        filesToDelete.add(file.filename);
        filesToUpsert.push({ path: file.filename, sha: file.sha });
      }
    }

    return {
      filesToUpsert,
      filesToDelete: Array.from(filesToDelete),
    };
  } catch {
    // Missing base commit (e.g. force-push) or transient compare error → full sync
    return null;
  }
}

async function deleteFileChunksFromPinecone(
  namespace: string,
  filePaths: string[]
) {
  if (filePaths.length === 0) {
    return;
  }

  const index = getPineconeIndex(namespace);

  for (const filePath of filePaths) {
    const prefix = buildFileChunkPrefix(filePath);
    const idsToDelete: string[] = [];
    let paginationToken: string | undefined;

    try {
      do {
        const page = await index.documents.list({
          prefix,
          limit: 100,
          paginationToken,
        });

        for (const doc of page.documents ?? []) {
          if (doc._id) {
            idsToDelete.push(doc._id);
          }
        }

        paginationToken = page.pagination?.next;
      } while (paginationToken);

      if (idsToDelete.length > 0) {
        await index.documents.delete({ ids: idsToDelete });
      }
    } catch (error) {
      const status =
        error && typeof error === "object" && "status" in error
          ? error.status
          : undefined;
      if (status !== 404) {
        throw error;
      }
    }
  }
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
  const repoSync = await prisma.$transaction(async (tx) => {
    const existing = await tx.repoSync.findUnique({
      where: { repoFullName },
      select: { status: true },
    });

    if (existing?.status === "pending" || existing?.status === "syncing") {
      throw new Error("A sync is already running for this repository.");
    }

    // Re-check inside transaction so concurrent clicks cannot exceed FREE_MAX_REPOS
    const otherUsedSlots = await tx.repoSync.count({
      where: {
        installationId,
        repoFullName: { not: repoFullName },
        status: { in: ["pending", "syncing", "synced"] },
      },
    });

    if (otherUsedSlots >= FREE_MAX_REPOS) {
      throw new Error(
        `All ${FREE_MAX_REPOS} repo slots are used. Remove a synced repo (or cancel a running sync) to add another.`
      );
    }

    return tx.repoSync.upsert({
      where: { repoFullName },
      create: { installationId, repoFullName, branch, status: "pending" },
      update: { installationId, branch, status: "pending" },
    });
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
        const failedSync = await prisma.repoSync.update({
          where: { id: repoSyncId },
          data: { status: "failed" },
          select: { installationId: true, repoFullName: true, branch: true },
        });
        const rawError = event.data.error as { message?: string } | undefined;
        const reason = rawError?.message || "Sync job failed.";
        const userId = await getUserByInstallationId(failedSync.installationId);

        await recordActivity({
          userId,
          installationId: failedSync.installationId,
          category: "sync",
          action: "failed",
          status: "failed",
          target: failedSync.repoFullName,
          summary: `Sync failed (${failedSync.branch}): ${reason}`,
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

    const headSha = await step.run("fetch-head-sha", async () => {
      return getLatestCommitSha(
        repoSync.installationId,
        repoSync.repoFullName,
        repoSync.branch
      );
    });

    // If the branch hasn't moved since the last completed sync, skip re-indexing
    if (repoSync.lastSyncedSha && repoSync.lastSyncedSha === headSha) {
      await step.run("mark-up-to-date", async () => {
        await prisma.repoSync.update({
          where: { id: repoSyncId },
          data: {
            status: "synced",
            syncedAt: new Date(),
          },
        });
        const userId = await getUserByInstallationId(repoSync.installationId);
        await recordActivity({
          userId,
          installationId: repoSync.installationId,
          category: "sync",
          action: "synced",
          status: "success",
          target: repoSync.repoFullName,
          summary: `Already up to date on branch ${repoSync.branch}.`,
        });
      });

      return {
        repoSyncId,
        namespace,
        mode: "noop",
        fileCount: 0,
        chunkCount: repoSync.chunkCount,
        status: "synced",
      };
    }

    const incrementalPlan = repoSync.lastSyncedSha
      ? await step.run("compute-incremental-diff", async () => {
          return getIncrementalSyncPlan(
            repoSync.installationId,
            repoSync.repoFullName,
            repoSync.lastSyncedSha!,
            headSha
          );
        })
      : null;

    const isIncremental = incrementalPlan !== null;
    let allowedFiles: RepoFile[];

    if (isIncremental) {
      allowedFiles = incrementalPlan.filesToUpsert;

      await step.run("delete-stale-file-chunks", async () => {
        await deleteFileChunksFromPinecone(
          namespace,
          incrementalPlan.filesToDelete
        );
      });
    } else {
      allowedFiles = await step.run("fetch-repo-files", async () => {
        return getRepoFiles(
          repoSync.installationId,
          repoSync.repoFullName,
          repoSync.branch
        );
      });

      // Full sync: clear namespace and reset chunkCount so failed mid-syncs don't hold phantom quota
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
    }

    let upsertedChunkCount = 0;

    for (let start = 0; start < allowedFiles.length; start += FILE_BATCH_SIZE) {
      const batch = allowedFiles.slice(start, start + FILE_BATCH_SIZE);
      const batchNumber = start / FILE_BATCH_SIZE + 1;

      const savedCount = await step.run(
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
            return 0;
          }

          await saveChunksToPinecone(
            chunks,
            repoSync.repoFullName,
            repoSync.branch,
            namespace
          );

          return chunks.length;
        }
      );

      upsertedChunkCount += savedCount;
    }

    await step.run("mark-synced", async () => {
      await prisma.repoSync.update({
        where: { id: repoSyncId },
        data: {
          status: "synced",
          lastSyncedSha: headSha,
          syncedAt: new Date(),
          ...(isIncremental ? {} : { chunkCount: upsertedChunkCount }),
        },
      });
      const userId = await getUserByInstallationId(repoSync.installationId);
      const summary = isIncremental
        ? `Incremental sync on ${repoSync.branch}: updated ${allowedFiles.length} files, removed ${incrementalPlan.filesToDelete.length} stale entries.`
        : `Synced ${allowedFiles.length} files on branch ${repoSync.branch}.`;

      await recordActivity({
        userId,
        installationId: repoSync.installationId,
        category: "sync",
        action: "synced",
        status: "success",
        target: repoSync.repoFullName,
        summary,
      });
    });

    return {
      repoSyncId,
      namespace,
      mode: isIncremental ? "incremental" : "full",
      fileCount: allowedFiles.length,
      chunkCount: isIncremental ? repoSync.chunkCount : upsertedChunkCount,
      status: "synced",
    };
  }
);

