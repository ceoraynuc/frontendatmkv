import type { ReactNode } from "react";
import { cn } from "./cn";

export type BadgeTone = "green" | "gray" | "red" | "amber";

const tones: Record<BadgeTone, string> = {
  green: "bg-primary-50 text-primary-700 dark:bg-primary-350/15 dark:text-primary-350",
  gray: "bg-gray-100 text-gray-700 dark:bg-white/[0.08] dark:text-gray-300",
  red: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  amber: "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
};

export function Badge({ tone = "green", children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}
