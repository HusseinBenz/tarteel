/* The controls of the top bars: search, color key, language, theme. */
import { Moon, Palette, Search, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { toggleTheme, useResolvedTheme } from "@/lib/theme"
import { cn } from "@/lib/utils"
import { useShellUI } from "./shell-context"

const MAC = /Mac|iPhone|iPad/.test(navigator.platform)

/** wide: a field-like button with the shortcut; otherwise an icon. */
export function SearchButton({ wide }: { wide?: boolean }) {
  const { t } = useI18n()
  const { openSearch } = useShellUI()
  if (!wide)
    return (
      <Button type="button" variant="ghost" size="icon" className="size-11" onClick={openSearch} aria-label={t("Search")}>
        <Search aria-hidden="true" className="size-5" />
      </Button>
    )
  return (
    <Button type="button" variant="outline" className="w-56 justify-start text-muted-foreground" onClick={openSearch} aria-keyshortcuts={MAC ? "Meta+K" : "Control+K"}>
      <Search aria-hidden="true" />
      <span>{t("Search")}</span>
      <span className="kbd-hint ms-auto rounded border px-1.5 text-xs" dir="ltr" aria-hidden="true">
        {MAC ? "⌘K" : "Ctrl K"}
      </span>
    </Button>
  )
}

/** The labeled button that opens the color key without leaving the page. Its name is the text on it.
 *  short: the label "Colors", where "Color key" does not fit.
 *  compact: only the icon where there is no room (the name stays for screen readers). */
export function ColorKeyButton({ short, compact, className, variant = "outline" }: { short?: boolean; compact?: boolean; className?: string; variant?: "outline" | "ghost" }) {
  const { t } = useI18n()
  const { openColors } = useShellUI()
  return (
    <Button type="button" variant={variant} className={cn("color-key-button h-11 lg:h-9", short && "px-2.5", compact && "tight:w-11 tight:px-0", className)} onClick={openColors} aria-haspopup="dialog" title={t("Open the tajweed color key")}>
      {!short && <Palette aria-hidden="true" />}
      <span className={cn(compact && "tight:sr-only")}>{t(short ? "Colors" : "Color key")}</span>
    </Button>
  )
}

/** Labeled with the language it switches to. */
export function LanguageButton({ className }: { className?: string }) {
  const { lang, setLang, canSwitch } = useI18n()
  if (!canSwitch) return null
  const other = lang === "ar" ? "en" : "ar"
  const label = other === "ar" ? "العربية" : "English"
  return (
    <Button type="button" variant="ghost" id="btn-language" className={cn("h-11 px-2.5 lg:h-9", className)} lang={other} dir={other === "ar" ? "rtl" : "ltr"} aria-label={label} onClick={() => setLang(other)}>
      {label}
    </Button>
  )
}

export function ThemeButton({ className }: { className?: string }) {
  const { t } = useI18n()
  const dark = useResolvedTheme() === "dark"
  return (
    <Button type="button" variant="ghost" size="icon" id="btn-theme" className={cn("size-11 lg:size-9", className)} onClick={toggleTheme} aria-label={t("Switch light or dark theme")} title={t("Theme")}>
      {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </Button>
  )
}
