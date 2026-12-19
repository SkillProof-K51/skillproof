import { cn } from "cn"

/** A thin bar for a 0–100 value, shown beside its number (a gap, a pass rate, a share). */
function Meter({ value, label, className }: { value: number; label: string; className?: string }) {
  const v = Math.min(100, Math.max(0, Math.round(value)))
  return (
    <div
      data-slot="meter"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div className="h-full rounded-full bg-primary" style={{ width: `${v}%` }} />
    </div>
  )
}

export { Meter }
