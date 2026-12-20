"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import type { RepoSyncStatus } from "@/features/dashboard/lib/type";
import { CancelRepoSync, SyncRepoCodeBase } from "../action/RepoSync";
import { githubRepoKeys } from "../hooks/useRepo";

type SyncButtonProps = {
  repoFullName: string;
  branch: string;
  status?: RepoSyncStatus | null;
};

export function SyncButton({ repoFullName, branch, status }: SyncButtonProps) {
  const queryClient = useQueryClient();
  const [isStarting, setIsStarting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const prevStatusRef = useRef<RepoSyncStatus | null | undefined>(status);
  const cancelledRef = useRef(false);

  const isRunning = status === "pending" || status === "syncing";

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
      await SyncRepoCodeBase(repoFullName, branch);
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
    <Button
      size="sm"
      variant="outline"
      disabled={isStarting}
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
  );
}
