/* Noor, the Tarteel mascot, drawn in the interface's neutrals: color is kept for tajweed. */
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export function Noor({ size = 96, label, className }: { size?: number; label?: string; className?: string }) {
  const { t } = useI18n()
  return (
    <svg viewBox="0 0 240 240" width={size} height={size} role="img" aria-label={label ?? t("Noor, the Tarteel mascot")} className={cn("mascot shrink-0", className)}>
      <path fill="var(--foreground)" d="M120 28c-30 0-50 22-50 50 0 7 1 13 4 19 8-10 22-17 46-17s38 7 46 17c3-6 4-12 4-19 0-28-20-50-50-50z" />
      <path fill="var(--muted)" stroke="var(--foreground)" strokeWidth="4" strokeLinejoin="round" d="M141 10a23 23 0 1 0 5 42 18 18 0 1 1-5-42z" />
      <circle cx="120" cy="136" r="78" fill="var(--card)" stroke="var(--foreground)" strokeWidth="5" />
      <circle cx="86" cy="150" r="12" fill="var(--muted)" />
      <circle cx="154" cy="150" r="12" fill="var(--muted)" />
      <ellipse cx="92" cy="125" rx="9" ry="12" fill="var(--foreground)" />
      <ellipse cx="148" cy="125" rx="9" ry="12" fill="var(--foreground)" />
      <circle cx="95" cy="120" r="3.5" fill="var(--card)" />
      <circle cx="151" cy="120" r="3.5" fill="var(--card)" />
      <path fill="var(--card)" stroke="var(--foreground)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" d="M101 152c6 12 32 12 38 0" />
      <rect x="62" y="186" width="116" height="34" rx="9" fill="var(--card)" stroke="var(--foreground)" strokeWidth="5" />
      <path stroke="var(--foreground)" strokeWidth="4" d="M120 186v34" />
      <path stroke="var(--muted-foreground)" strokeWidth="3" strokeLinecap="round" d="M76 198h32M76 207h26M132 198h32M132 207h26" />
    </svg>
  )
}
