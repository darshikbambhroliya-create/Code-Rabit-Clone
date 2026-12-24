"use client";

import { useMemo, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  GitPullRequest,
  MessageSquareText,
  Trash2,
} from "lucide-react";
import { HankoStamp } from "@/components/japanese-art";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { statusBadge } from "@/features/dashboard/component/status-style";
import { parseReviewComment } from "@/features/review/lib/parse-review";
import { cn } from "@/lib/utils";
import type { HistoryEntry } from "../server/log";

function getDateGroupLabel(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (date.toDateString() === now.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

export function HistoryView({ entries }: { entries: HistoryEntry[] }) {
  const [activeEntry, setActiveEntry] = useState<HistoryEntry | null>(null);

  const activeReview = activeEntry?.reviewComment
    ? parseReviewComment(activeEntry.reviewComment)
    : null;

  const grouped = useMemo(() => {
    const map = new Map<string, HistoryEntry[]>();
    for (const entry of entries) {
      const label = getDateGroupLabel(entry.createdAt);
      const bucket = map.get(label) ?? [];
      bucket.push(entry);
      map.set(label, bucket);
    }
    return Array.from(map.entries());
  }, [entries]);

  return (
    <div className="space-y-4 pt-6">
      {grouped.length === 0 ? (
        <Card className="border-dashed bg-muted/20">
          <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-xl border border-border bg-card">
              <Clock className="size-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-semibold">No history yet</p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              AI-reviewed PRs and removed repositories will appear here
              permanently — even after a repo is unsynced.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {grouped.map(([dateLabel, items]) => (
            <Card
              key={dateLabel}
              className="overflow-hidden border-border bg-card shadow-xs"
            >
              <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 bg-muted/20 py-3">
                <div className="flex items-center gap-2">
                  <HankoStamp char="歴" className="size-5 text-[10px]" />
                  <CardTitle className="text-xs font-semibold uppercase tracking-wider">
                    {dateLabel}
                  </CardTitle>
                </div>
                <CardDescription className="text-[11px] tabular-nums">
                  {items.length} item{items.length === 1 ? "" : "s"}
                </CardDescription>
              </CardHeader>

              <CardContent className="divide-y divide-border/50 p-0">
                {items.map((entry) => {
                  const isRemoved = entry.kind === "repo_removed";
                  const Icon = isRemoved ? Trash2 : GitPullRequest;
                  const parsed = entry.reviewComment
                    ? parseReviewComment(entry.reviewComment)
                    : null;

                  return (
                    <div
                      key={entry.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          className={cn(
                            "mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg",
                            isRemoved
                              ? "bg-primary/10 text-primary"
                              : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          )}
                        >
                          <Icon className="size-4" />
                        </span>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate font-mono text-xs font-semibold text-foreground">
                              {entry.target}
                            </p>
                            {!isRemoved && entry.repoRemoved ? (
                              <span className={statusBadge("warning")}>
                                repo removed
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {entry.summary}
                          </p>
                          {parsed?.summary ? (
                            <p className="line-clamp-2 text-xs text-foreground/85">
                              {parsed.summary}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 pl-11 sm:pl-0">
                        {entry.reviewComment ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setActiveEntry(entry)}
                            className="h-7 gap-1.5 px-2.5 text-xs"
                          >
                            <MessageSquareText className="size-3.5" />
                            View AI review
                          </Button>
                        ) : null}
                        <span
                          className={statusBadge(
                            isRemoved ? "neutral" : "success"
                          )}
                        >
                          {isRemoved ? "Removed" : "AI reviewed"}
                        </span>
                        <span
                          suppressHydrationWarning
                          className="text-[11px] text-muted-foreground tabular-nums"
                        >
                          {formatDistanceToNow(new Date(entry.createdAt), {
                            addSuffix: true,
                          })}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* AI Review Message Dialog */}
      <Dialog
        open={activeEntry !== null}
        onOpenChange={(open) => {
          if (!open) setActiveEntry(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          {activeEntry ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <span className="font-mono text-xs font-medium text-primary">
                    {activeEntry.target}
                  </span>
                  {activeEntry.repoRemoved ? (
                    <span className={statusBadge("warning")}>repo removed</span>
                  ) : null}
                </div>
                <DialogTitle className="text-base">
                  {activeEntry.summary}
                </DialogTitle>
                <DialogDescription suppressHydrationWarning>
                  Reviewed{" "}
                  {formatDistanceToNow(new Date(activeEntry.createdAt), {
                    addSuffix: true,
                  })}
                </DialogDescription>
              </DialogHeader>

              {activeReview ? (
                <div className="space-y-4 pt-2 text-xs leading-relaxed">
                  {activeReview.summary ? (
                    <p className="rounded-lg border border-border bg-muted/30 p-3 text-foreground">
                      {activeReview.summary}
                    </p>
                  ) : null}

                  {activeReview.issues ? (
                    <div className="space-y-1.5 rounded-lg border border-red-500/30 bg-red-500/8 p-3.5">
                      <p className="flex items-center gap-1.5 font-semibold text-red-700 dark:text-red-300">
                        <AlertOctagon className="size-3.5" />
                        Issues
                      </p>
                      <pre className="whitespace-pre-wrap font-sans text-xs text-foreground/90">
                        {activeReview.issues}
                      </pre>
                    </div>
                  ) : null}

                  {activeReview.suggestions ? (
                    <div className="space-y-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5">
                      <p className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="size-3.5" />
                        Suggestions
                      </p>
                      <pre className="whitespace-pre-wrap font-sans text-xs text-foreground/90">
                        {activeReview.suggestions}
                      </pre>
                    </div>
                  ) : null}

                  {activeReview.good ? (
                    <div className="space-y-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/8 p-3.5">
                      <p className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="size-3.5" />
                        What looks good
                      </p>
                      <pre className="whitespace-pre-wrap font-sans text-xs text-foreground/90">
                        {activeReview.good}
                      </pre>
                    </div>
                  ) : null}

                  {!activeReview.issues &&
                  !activeReview.suggestions &&
                  !activeReview.good ? (
                    <pre className="whitespace-pre-wrap rounded-lg border border-border bg-muted/20 p-3.5 font-sans text-xs text-foreground/90">
                      {activeReview.raw}
                    </pre>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
