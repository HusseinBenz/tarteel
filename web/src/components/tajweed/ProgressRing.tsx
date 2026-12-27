import { cn } from "@/lib/utils"

/** value from 0 to 1 (more is shown as full); label: the text in the middle, e.g. "8/20". */
export function ProgressRing({ value, label, size = 96, className }: { value: number; label: string; size?: number; className?: string }) {
  const c = 2 * Math.PI * 26
  const p = Math.max(0, Math.min(1, value || 0))
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label={label} className={cn("ring-svg shrink-0", className)}>
      <circle cx="32" cy="32" r="26" fill="none" stroke="var(--muted)" strokeWidth="5" />
      {p > 0 && <circle cx="32" cy="32" r="26" fill="none" stroke="var(--foreground)" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform="rotate(-90 32 32)" />}
      <text x="32" y="36" textAnchor="middle" direction="ltr" unicodeBidi="isolate" fontSize="12" fontWeight="600" fill="var(--foreground)" className="tabular-nums">
        {label}
      </text>
    </svg>
  )
}
