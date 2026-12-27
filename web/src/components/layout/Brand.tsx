import { useI18n } from "@/lib/i18n"
import { Link } from "@/lib/router"
import { cn } from "@/lib/utils"

export function Brand({ className, compact }: { className?: string; compact?: boolean }) {
  const { t } = useI18n()
  return (
    <Link to="/" aria-label={t("Tarteel home")} className={cn("flex min-h-11 items-center gap-2 rounded-md text-base font-semibold", className)}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0 fill-current">
        <path d="M15.5 3a9.5 9.5 0 1 0 0 18 8 8 0 1 1 0-18z" />
        <circle cx="17.5" cy="8" r="1.8" />
      </svg>
      <span className={cn(compact && "max-[374px]:sr-only")}>{t("Tarteel")}</span>
    </Link>
  )
}
