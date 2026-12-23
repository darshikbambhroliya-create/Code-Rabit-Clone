import { App } from "octokit";
import { env } from "@/env";

let githubApp: App | null = null;

export function getGithubApp() {
  if (!githubApp) {
    githubApp = new App({
      appId: env.GITHUB_APP,
      privateKey: env.GITHUB_PRIVATE_KEY.replace(/\\n/g, "\n").replace(
        /^"|"$/g,
        ""
      ),
      webhooks: {
        secret: env.GITHUB_WEBHOOK_SECRET,
      },
    });
  }
  return githubApp;
}

export function getGithubInstallationUrl(userId: string) {
  const appSlug = env.GITHUB_APP_NAME?.trim() || "code-rabit";
  const url = new URL(`https://github.com/apps/${appSlug}/installations/new`);
  url.searchParams.set("state", userId);
  return url.toString();
}
