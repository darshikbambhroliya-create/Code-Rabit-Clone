import { App } from "octokit";

let githubApp: App | null = null;

export function getGithubApp() {
  if (!githubApp) {
    githubApp = new App({
      appId: process.env.GITHUB_APP!,
      privateKey: process.env
        .GITHUB_PRIVATE_KEY!.replace(/\\n/g, "\n")
        .replace(/^"|"$/g, ""),
      webhooks: {
        secret: process.env.GITHUB_WEBHOOK_SECRET!,
      },
    });
  }
  console.log(
    "Webhook secret loaded:",
    Boolean(process.env.GITHUB_WEBHOOK_SECRET)
  );
  return githubApp;
}

export function getGithubInstallationUrl(userId: string) {
  const appName = process.env.GITHUB_APP_NAME!;
  const url = new URL(`https://github.com/apps/${appName}/installations/new`);
  url.searchParams.set("state", userId);
  return url.toString();
}
