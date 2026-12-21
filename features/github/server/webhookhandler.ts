import { prisma } from "@/utils/db";
import { getGithubApp } from "../utils/github-app";
import { savePullRequest } from "../action/installation";

export type PullRequestWebhookPayload = {
  action: string;
  installation: { id: number };
  repository: { full_name: string };
  pull_request: {
    number: number;
    title: string;
    user: { login: string } | null;
    head: { sha: string };
    base: { ref: string };
  };
};

const REVIEWABLE_ACTIONS = ["opened", "synchronize", "reopened"];

async function isSignatureValid(payload: string, signature: string | null) {
  if (!signature) {
    return false;
  }

  const app = getGithubApp();
  return app.webhooks.verify(payload, signature);
}

export async function handleGithubWebhook(req: Request) {
  const payload = await req.text();

  const signature = req.headers.get("x-hub-signature-256");
  const eventName = req.headers.get("x-github-event");

  const isValid = await isSignatureValid(payload, signature);
  if (!isValid) {
    return Response.json({ error: "Invalid Webhook" }, { status: 401 });
  }

  if (eventName !== "pull_request") {
    return Response.json({ receive: true });
  }

  const event = JSON.parse(payload) as PullRequestWebhookPayload;

  if (!REVIEWABLE_ACTIONS.includes(event.action)) {
    return Response.json({ receive: true });
  }

  // Only trigger AI PR reviews for repos the owner explicitly synced
  const repoSync = await prisma.repoSync.findUnique({
    where: { repoFullName: event.repository.full_name },
    select: { installationId: true, status: true },
  });

  if (
    !repoSync ||
    repoSync.installationId !== event.installation.id ||
    repoSync.status !== "synced"
  ) {
    return Response.json({ receive: true, skipped: "repo_not_synced" });
  }

  await savePullRequest(event);

  return Response.json({ receive: true });
}
