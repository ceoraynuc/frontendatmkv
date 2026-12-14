import { cn } from "./cn";

export function ProgressBar({
  value,
  label,
  showValue = false,
  className,
}: {
  value: number;
  label?: string;
  showValue?: boolean;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={className}>
      {(label || showValue) && (
        <div className="mb-1 flex justify-between text-sm">
          {label && <span className="text-gray-700 dark:text-gray-300">{label}</span>}
          {showValue && <span className="font-medium text-primary-700 dark:text-primary-350">{pct}%</span>}
        </div>
      )}
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-white/[0.08]"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Progress"}
      >
        <div className={cn("h-full rounded-full bg-primary-700 transition-all dark:bg-primary-350")} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
