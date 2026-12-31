import { getGithubApp } from "../github/utils/github-app";

export function buildReviewInProgressComment(fileCount?: number) {
  const scope =
    fileCount && fileCount > 0
      ? `Inspecting ${fileCount} changed file${fileCount === 1 ? "" : "s"} and checking repo context.`
      : "Preparing the ink stone and inspecting your diff.";

  return [
    `> **MergeStamp 印** — 🖋️ *Reviewing your scroll...*`,
    `>`,
    `> ${scope}`,
    `> *This comment will update automatically when the review is ready.*`,
  ].join("\n");
}

export async function postPrComment(
  installationId: number,
  repoFullName: string,
  prNumber: number,
  body: string
): Promise<number> {
  const app = getGithubApp();
  const octokit = await app.getInstallationOctokit(installationId);
  const [owner, repo] = repoFullName.split("/");
  const { data } = await octokit.request(
    "POST /repos/{owner}/{repo}/issues/{issue_number}/comments",
    {
      owner,
      repo,
      issue_number: prNumber,
      body,
    }
  );
  return Number(data.id);
}

export async function updatePrComment(
  installationId: number,
  repoFullName: string,
  commentId: number,
  body: string
) {
  const app = getGithubApp();
  const octokit = await app.getInstallationOctokit(installationId);
  const [owner, repo] = repoFullName.split("/");
  await octokit.request(
    "PATCH /repos/{owner}/{repo}/issues/comments/{comment_id}",
    {
      owner,
      repo,
      comment_id: commentId,
      body,
    }
  );
}

export async function addPrReaction(
  installationId: number,
  repoFullName: string,
  prNumber: number,
  content: "eyes" | "rocket" = "eyes"
) {
  const app = getGithubApp();
  const octokit = await app.getInstallationOctokit(installationId);
  const [owner, repo] = repoFullName.split("/");
  await octokit.request(
    "POST /repos/{owner}/{repo}/issues/{issue_number}/reactions",
    {
      owner,
      repo,
      issue_number: prNumber,
      content,
    }
  );
}
