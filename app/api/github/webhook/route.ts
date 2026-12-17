import { handleGithubWebhook } from "@/features/github/server/webhookhandler";

export async function POST(req: Request) {
  return handleGithubWebhook(req);
}
