"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, Loader2, RefreshCw, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import type { RepoSyncStatus } from "@/features/dashboard/lib/type";
import {
  CancelRepoSync,
  SyncRepoCodeBase,
  UnsyncRepoAction,
} from "../action/RepoSync";
import { githubRepoKeys } from "../hooks/useRepo";

type SyncButtonProps = {
  repoFullName: string;
  branch: string;
  status?: RepoSyncStatus | null;
};

export function SyncButton({
  repoFullName,
  branch,
  status,
}: SyncButtonProps) {
  const queryClient = useQueryClient();
  const [isStarting, setIsStarting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isUnsyncing, setIsUnsyncing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [byokModalOpen, setByokModalOpen] = useState(false);
  const prevStatusRef = useRef<RepoSyncStatus | null | undefined>(status);
  const cancelledRef = useRef(false);

  const isRunning = status === "pending" || status === "syncing";
  const canUnsync = status === "synced" || status === "failed";

  useEffect(() => {
    const prevStatus = prevStatusRef.current;
    const wasRunning = prevStatus === "pending" || prevStatus === "syncing";

    if (wasRunning && status === "synced") {
      toast.add({
        type: "success",
        title: "Sync completed",
        description: `${repoFullName} is indexed and ready for PR reviews.`,
      });
    } else if (wasRunning && status === "failed" && !cancelledRef.current) {
      toast.add({
        type: "error",
        title: "Sync failed",
        description: `Could not finish syncing ${repoFullName}.`,
      });
    }

    if (status !== "pending" && status !== "syncing") {
      cancelledRef.current = false;
    }

    prevStatusRef.current = status;
  }, [status, repoFullName]);

  const label = isStarting
    ? "Starting..."
    : status === "synced"
      ? "Re-sync"
      : status === "failed"
        ? "Retry"
        : "Sync";

  async function handleSync() {
    cancelledRef.current = false;
    setIsStarting(true);
    try {
      const result = await SyncRepoCodeBase(repoFullName, branch);
      if (!result.ok) {
        if (result.code === "byok_required") {
          setByokModalOpen(true);
          return;
        }

        const isWarning =
          result.code === "repo_limit" || result.code === "cooldown";

        toast.add({
          type: isWarning ? "warning" : "error",
          title:
            result.code === "repo_limit"
              ? "No repo slots left"
              : result.code === "cooldown"
                ? "Please wait"
                : result.code === "already_running"
                  ? "Already syncing"
                  : "Could not start sync",
          description: result.error,
        });
        return;
      }

      await queryClient.invalidateQueries({ queryKey: githubRepoKeys.all });
    } catch (error) {
      console.error("Failed to trigger repo sync:", error);
      toast.add({
        type: "error",
        title: "Could not start sync",
        description: `Failed to start syncing ${repoFullName}.`,
      });
    } finally {
      setIsStarting(false);
    }
  }

  async function handleCancel() {
    cancelledRef.current = true;
    setIsCancelling(true);
    try {
      await CancelRepoSync(repoFullName);
      toast.add({
        type: "info",
        title: "Sync cancelled",
        description: `Stopped syncing ${repoFullName}.`,
      });
      await queryClient.invalidateQueries({ queryKey: githubRepoKeys.all });
    } catch (error) {
      cancelledRef.current = false;
      console.error("Failed to cancel repo sync:", error);
      toast.add({
        type: "error",
        title: "Could not cancel sync",
        description: `Failed to stop syncing ${repoFullName}.`,
      });
    } finally {
      setIsCancelling(false);
    }
  }

  async function handleUnsync() {
    setIsUnsyncing(true);
    try {
      const result = await UnsyncRepoAction(repoFullName);
      if (!result.ok) {
        toast.add({
          type: "error",
          title: "Could not unsync repository",
          description: result.error,
        });
        return;
      }

      setConfirmOpen(false);
      toast.add({
        type: "success",
        title: "Repository removed",
        description: `Removed ${repoFullName} and freed 1 repo slot.`,
      });
      await queryClient.invalidateQueries({ queryKey: githubRepoKeys.all });
    } catch (error) {
      console.error("Failed to unsync repo:", error);
      toast.add({
        type: "error",
        title: "Could not unsync repository",
        description: `Failed to remove vectors for ${repoFullName}.`,
      });
    } finally {
      setIsUnsyncing(false);
    }
  }

  if (isRunning) {
    return (
      <Button
        size="sm"
        variant="outline"
        disabled={isCancelling}
        onClick={handleCancel}
        className="h-7 shrink-0 border-red-500/40 bg-red-500/10 px-3 text-xs font-medium text-red-700 hover:bg-red-500/20 dark:text-red-400"
      >
        {isCancelling ? (
          <Loader2 className="size-3 animate-spin" />
        ) : (
          <X className="size-3" />
        )}
        {isCancelling ? "Stopping..." : "Cancel"}
      </Button>
    );
  }

  return (
    <>
      <div className="flex shrink-0 items-center gap-1">
        {canUnsync ? (
          <Button
            size="icon-sm"
            variant="ghost"
            disabled={isStarting || isUnsyncing}
            onClick={() => setConfirmOpen(true)}
            aria-label={`Unsync ${repoFullName}`}
            title="Remove synced repo"
            className="size-7 text-muted-foreground hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400"
          >
            <Trash2 className="size-3.5" />
          </Button>
        ) : null}

        <Button
          size="sm"
          variant="outline"
          disabled={isStarting || isUnsyncing}
          onClick={handleSync}
          className="h-7 shrink-0 border-border/70 px-3 text-xs font-medium hover:border-blue-500/50 hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400"
        >
          {isStarting ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <RefreshCw className="size-3" />
          )}
          {label}
        </Button>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remove {repoFullName}?</DialogTitle>
            <DialogDescription>
              This clears its saved code and frees <strong>1 repo slot</strong>{" "}
              so you can sync another repository.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              disabled={isUnsyncing}
              onClick={() => setConfirmOpen(false)}
            >
              Keep synced
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={isUnsyncing}
              onClick={handleUnsync}
              className="gap-1.5"
            >
              {isUnsyncing ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Trash2 className="size-3.5" />
              )}
              {isUnsyncing ? "Removing..." : "Remove repo"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={byokModalOpen} onOpenChange={setByokModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
              <KeyRound className="size-5" />
            </div>
            <DialogTitle>Add your AI API key first</DialogTitle>
            <DialogDescription>
              To sync <strong>{repoFullName}</strong> and get AI pull request
              reviews, add your own API key (RapidRouter, Claude, Gemini, or
              OpenAI) in Settings.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setByokModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href="/dashboard/settings" />}
              onClick={() => setByokModalOpen(false)}
              className="gap-1.5"
            >
              <KeyRound className="size-3.5" />
              Go to Settings
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
