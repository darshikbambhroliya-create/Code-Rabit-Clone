import { getGithubApp } from "../github/utils/github-app";
import { isSkippedFile } from "../repo-sync/server/RepoSyncFunction";
import { PrFile } from "./types/review";

const FILES_PER_PAGE = 100;
const MAX_PR_FILES = 50;
const MAX_PAGES = 10;
const MAX_FULL_FILES = 6;
const MAX_FULL_FILE_BYTES = 16_000;
const MAX_TOTAL_FULL_FILE_BYTES = 48_000;

export async function getPullRequestFiles(
  installationId: number,
  repoFullName: string,
  prNumber: number
): Promise<PrFile[]> {
  const app = getGithubApp();
  const octokit = await app.getInstallationOctokit(installationId);
  const [owner, repo] = repoFullName.split("/");
  const files: PrFile[] = [];

  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data } = await octokit.request(
      "GET /repos/{owner}/{repo}/pulls/{pull_number}/files",
      {
        owner,
        repo,
        pull_number: prNumber,
        per_page: FILES_PER_PAGE,
        page,
      }
    );

    for (const file of data) {
      if (!file.patch || isSkippedFile(file.filename)) {
        continue;
      }

      files.push({ filePath: file.filename, patch: file.patch });

      if (files.length >= MAX_PR_FILES) {
        return files;
      }
    }

    if (data.length < FILES_PER_PAGE) {
      break;
    }
  }

  return files;
}

export async function getPullRequestFileContents(
  installationId: number,
  repoFullName: string,
  prNumber: number,
  filePaths: string[]
): Promise<string[]> {
  const targets = Array.from(new Set(filePaths)).slice(0, MAX_FULL_FILES);
  if (targets.length === 0) {
    return [];
  }

  const app = getGithubApp();
  const octokit = await app.getInstallationOctokit(installationId);
  const [owner, repo] = repoFullName.split("/");

  const { data: pr } = await octokit.request(
    "GET /repos/{owner}/{repo}/pulls/{pull_number}",
    { owner, repo, pull_number: prNumber }
  );
  const ref = pr.head.sha;

  const fetched = await Promise.all(
    targets.map(async (filePath) => {
      try {
        const { data } = await octokit.request(
          "GET /repos/{owner}/{repo}/contents/{path}",
          { owner, repo, path: filePath, ref }
        );

        if (Array.isArray(data) || data.type !== "file" || !data.content) {
          return null;
        }

        if (data.size > MAX_FULL_FILE_BYTES) {
          return null;
        }

        const buffer = Buffer.from(data.content, "base64");
        if (buffer.includes(0) || buffer.byteLength > MAX_FULL_FILE_BYTES) {
          return null;
        }

        return { filePath, content: buffer.toString("utf8"), bytes: buffer.byteLength };
      } catch {
        // Deleted files or transient GitHub errors shouldn't block the review
        return null;
      }
    })
  );

  const results: string[] = [];
  let totalBytes = 0;

  for (const item of fetched) {
    if (!item) continue;
    if (totalBytes + item.bytes > MAX_TOTAL_FULL_FILE_BYTES) break;

    totalBytes += item.bytes;
    results.push(`File: ${item.filePath}\n\`\`\`\n${item.content}\n\`\`\``);
  }

  return results;
}
