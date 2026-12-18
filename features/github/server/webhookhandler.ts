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
  console.log(isValid);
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

  await savePullRequest(event);
  console.log("Webhook received");
  console.log("Event:", eventName);
  console.log("Signature valid:", isValid);
  console.log("Action:", event.action);
  return Response.json({ receive: true });
}
