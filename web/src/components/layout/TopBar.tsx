/* The browse layout's top bar. Wide screens: page title, search, color key, language, theme.
 * Narrow screens: brand, search, color key, language, settings. */
import { Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { Link, useRoute } from "@/lib/router"
import { cn } from "@/lib/utils"
import { Brand } from "./Brand"
import { ColorKeyButton, LanguageButton, SearchButton, ThemeButton } from "./HeaderActions"

export function TopBar({ desktop, title }: { desktop: boolean; title: string | null }) {
  const { t } = useI18n()
  const route = useRoute()
  return (
    <header className="topbar sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex h-14 w-full max-w-[1104px] items-center gap-2 px-3 lg:px-8">
        {desktop ? title !== null && <h1 className="truncate text-base font-semibold">{title}</h1> : <Brand compact />}
        <div className={cn("ms-auto flex items-center", desktop ? "gap-2" : "gap-0.5")}>
          <SearchButton wide={desktop} />
          <ColorKeyButton short={!desktop} variant={desktop ? "outline" : "ghost"} />
          <LanguageButton />
          {desktop ? (
            <ThemeButton />
          ) : (
            <Button asChild variant="ghost" size="icon" className={cn("size-11", route.name === "settings" && "bg-accent")}>
              <Link to="/settings" aria-label={t("Settings")} aria-current={route.name === "settings" ? "page" : undefined}>
                <Settings aria-hidden="true" className="size-5" />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}
