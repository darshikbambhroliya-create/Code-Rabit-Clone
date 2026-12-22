import { cn } from "@/lib/utils";

/** Background, border, and text colors for inline status badges. */
export const statusBadgeClass = {
  success:
    "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  warning:
    "border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300",
  danger:
    "border-red-500/35 bg-red-500/12 text-red-700 dark:text-red-300",
  info: "border-indigo-500/35 bg-indigo-500/12 text-indigo-800 dark:text-indigo-300",
  neutral: "border-border bg-muted text-muted-foreground",
} as const;

/** Button variants for primary actions like "Install" or "Disconnect". */
export const statusButtonClass = {
  success:
    "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-500/40 dark:bg-emerald-600 dark:hover:bg-emerald-500",
  danger:
    "border-red-500/40 bg-red-500/10 text-red-700 hover:bg-red-500/20 dark:text-red-400 dark:hover:bg-red-500/20",
  warning:
    "border-amber-500/40 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300",
} as const;

/**
 * Builds a complete className string for a small status badge pill.
 */
export function statusBadge(
  tone: keyof typeof statusBadgeClass,
  className?: string
) {
  return cn(
    "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize",
    statusBadgeClass[tone],
    className
  );
}
