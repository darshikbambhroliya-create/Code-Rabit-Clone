import { prisma } from "@/utils/db";

export type ActivityCategory = "sync" | "pr" | "github" | "ai";
export type ActivityStatus = "success" | "failed" | "warning" | "info";

export type ActivityInput = {
  userId?: string | null;
  installationId?: number | null;
  category: ActivityCategory;
  action: string;
  status: ActivityStatus;
  target: string;
  summary: string;
};

export type HistoryEntry = {
  id: string;
  kind: "pr_reviewed" | "repo_removed";
  target: string;
  summary: string;
  repoRemoved: boolean;
  /** Full AI review markdown — only returned on the owning user's History page. */
  reviewComment: string | null;
  createdAt: string;
};

function cleanSummary(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  return cleaned.length > 240 ? `${cleaned.slice(0, 240)}...` : cleaned;
}

/**
 * Saves one permanent line in `activity_log`.
 * Never throws so history logging can never break a sync, review, or user action.
 */
export async function recordActivity(input: ActivityInput): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: input.userId ?? null,
        installationId: input.installationId ?? null,
        category: input.category,
        action: input.action,
        status: input.status,
        target: input.target,
        summary: cleanSummary(input.summary),
      },
    });
  } catch (error) {
    console.warn("Could not record activity log:", error);
  }
}

/**
 * Loads only:
 * 1) PRs reviewed by AI (including ones from repos that were later removed, with AI message if available)
 * 2) Repos removed by the user
 */
export async function getUserHistory(
  userId: string,
  installationId: number | null,
  limit = 100
): Promise<HistoryEntry[]> {
  const ownerFilter = installationId
    ? { OR: [{ userId }, { installationId }] }
    : { userId };

  // Check which repos are currently synced + load reviewed PR messages for the owner
  const syncedRepoNames = new Set<string>();
  const reviewByTarget = new Map<
    string,
    { title: string; reviewComment: string | null; createdAt: string; id: string }
  >();

  if (installationId) {
    const [syncedRows, reviewedPrRows] = await Promise.all([
      prisma.repoSync.findMany({
        where: { installationId },
        select: { repoFullName: true },
      }),
      prisma.pull_request.findMany({
        where: { installationId, Status: "reviewed" },
        orderBy: { updatedAt: "desc" },
        take: limit,
        select: {
          id: true,
          repoFullName: true,
          prNumber: true,
          title: true,
          reviewComment: true,
          reviewAt: true,
          updatedAt: true,
        },
      }),
    ]);

    for (const row of syncedRows) {
      syncedRepoNames.add(row.repoFullName);
    }

    for (const pr of reviewedPrRows) {
      const target = `${pr.repoFullName}#${pr.prNumber}`;
      reviewByTarget.set(target, {
        id: pr.id,
        title: pr.title,
        reviewComment: pr.reviewComment,
        createdAt: (pr.reviewAt ?? pr.updatedAt).toISOString(),
      });
    }
  }

  const entries: HistoryEntry[] = [];
  const seenPrTargets = new Set<string>();

  // 1. Read permanent ActivityLog entries (PR reviewed + Repo removed ONLY)
  try {
    const logRows = await prisma.activityLog.findMany({
      where: {
        AND: [
          ownerFilter,
          {
            OR: [
              { category: "pr", action: "reviewed" },
              { category: "sync", action: "removed" },
            ],
          },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        category: true,
        action: true,
        target: true,
        summary: true,
        createdAt: true,
      },
    });

    for (const row of logRows) {
      const isRemovedRepo = row.category === "sync" && row.action === "removed";
      const repoName = row.target.split("#")[0];
      const matchedPr = isRemovedRepo ? undefined : reviewByTarget.get(row.target);

      if (!isRemovedRepo) {
        seenPrTargets.add(row.target);
      }

      entries.push({
        id: `log-${row.id}`,
        kind: isRemovedRepo ? "repo_removed" : "pr_reviewed",
        target: row.target,
        summary: matchedPr?.title || row.summary,
        repoRemoved: isRemovedRepo || !syncedRepoNames.has(repoName),
        reviewComment: matchedPr?.reviewComment ?? null,
        createdAt: row.createdAt.toISOString(),
      });
    }
  } catch (error) {
    console.warn(
      "Could not load activity_log (run prisma db push --config prisma7.config.ts):",
      error
    );
  }

  // 2. Include older reviewed PRs from `pull_request` table (even if repo was removed!)
  for (const [target, pr] of reviewByTarget.entries()) {
    if (seenPrTargets.has(target)) continue;
    const repoName = target.split("#")[0];

    entries.push({
      id: `pr-${pr.id}`,
      kind: "pr_reviewed",
      target,
      summary: pr.title,
      repoRemoved: !syncedRepoNames.has(repoName),
      reviewComment: pr.reviewComment,
      createdAt: pr.createdAt,
    });
  }

  return entries
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}
