import type { ReactNode } from "react";
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { Button } from "./Button";

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center dark:border-white/[0.12] dark:bg-[#161b22]">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-700 dark:bg-white/[0.06] dark:text-primary-350">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden="true" />}
      </span>
      <h3 className="font-semibold text-gray-800 dark:text-gray-100">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center dark:border-red-500/30 dark:bg-red-900/20"
    >
      <AlertTriangle className="mb-2 h-8 w-8 text-red-600 dark:text-red-400" aria-hidden="true" />
      <p className="font-medium text-red-700 dark:text-red-300">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry} icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** Inline error banner for forms. */
export function Alert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const styles = {
    error: "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300",
    success: "bg-primary-50 text-primary-800 dark:bg-primary-350/15 dark:text-primary-350",
    info: "bg-gray-50 text-gray-700 dark:bg-white/[0.05] dark:text-gray-300",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-lg px-4 py-2 text-sm ${styles}`}>
      {children}
    </div>
  );
}
