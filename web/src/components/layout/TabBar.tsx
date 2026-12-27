/* Narrow screens: the four destinations, within thumb reach. */
import { useI18n } from "@/lib/i18n"
import { Link, useRoute } from "@/lib/router"
import { cn } from "@/lib/utils"
import { DESTINATIONS } from "./nav"

export function TabBar() {
  const { t } = useI18n()
  const { section } = useRoute()
  return (
    <nav aria-label={t("Main")} className="nav tab-bar fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t bg-background px-1 pb-[env(safe-area-inset-bottom)]">
      {DESTINATIONS.map(({ section: s, to, label, icon: Icon }) => {
        const active = s === section
        return (
          <Link key={s} to={to} aria-current={active ? "page" : undefined} className={cn("flex min-h-16 flex-col items-center justify-center gap-1 rounded-md text-xs", active ? "font-semibold text-foreground" : "text-muted-foreground")}>
            <span className={cn("grid h-7 w-14 place-items-center rounded-full", active && "bg-foreground text-background")}>
              <Icon aria-hidden="true" className="size-5" />
            </span>
            {t(label)}
          </Link>
        )
      })}
    </nav>
  )
}
