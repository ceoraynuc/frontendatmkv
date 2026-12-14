import { Loader2 } from "lucide-react";
import { cn } from "./cn";

export function Spinner({ label = "Loading", className, size = 24 }: { label?: string; className?: string; size?: number }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-gray-500 dark:text-gray-400", className)} role="status">
      <Loader2 className="animate-spin text-primary-700 dark:text-primary-350" size={size} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** Grey placeholder blocks shown while a page loads. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-gray-100 dark:bg-white/[0.06]", className)} aria-hidden="true" />;
}

/** Full-width loading block for a page or card. */
export function LoadingState({ label = "Loading", rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div className="space-y-3" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-20 w-full" />
      ))}
    </div>
  );
}
