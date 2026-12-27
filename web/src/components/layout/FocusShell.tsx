/* The focus layout (lesson, session): no sidebar, tab bar or footer. One top bar: exit, title,
 * steps and progress, color key, and "More" (search, language, theme). */
import { createContext, useContext, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { EllipsisVertical, Languages, Moon, Search, Sun, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useI18n } from "@/lib/i18n"
import { toggleTheme, useResolvedTheme } from "@/lib/theme"
import { cn } from "@/lib/utils"
import { ColorKeyButton } from "./HeaderActions"
import { useShellUI } from "./shell-context"

/** What the browse top bar offers, without leaving the lesson or the sitting. */
function MoreMenu({ className }: { className?: string }) {
  const { lang, setLang, canSwitch, t } = useI18n()
  const { openSearch } = useShellUI()
  const dark = useResolvedTheme() === "dark"
  const trigger = useRef<HTMLButtonElement>(null)
  const search = useRef(false)
  const other = lang === "ar" ? "en" : "ar"
  const item = "min-h-11 gap-3 px-3 text-sm lg:min-h-9"
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button ref={trigger} type="button" variant="ghost" size="icon" className={cn("focus-more size-11 lg:size-9", className)} aria-label={t("More")} title={t("More")}>
          <EllipsisVertical aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        onCloseAutoFocus={(e) => {
          if (!search.current) return
          // Open the search once the menu is gone, so that closing it returns to the button.
          search.current = false
          e.preventDefault()
          trigger.current?.focus()
          openSearch()
        }}
      >
        <DropdownMenuItem className={item} data-act="search" onSelect={() => (search.current = true)}>
          <Search aria-hidden="true" />
          {t("Search")}
        </DropdownMenuItem>
        {canSwitch && (
          <DropdownMenuItem className={item} data-act="language" onSelect={() => setLang(other)}>
            <Languages aria-hidden="true" />
            <span lang={other} dir={other === "ar" ? "rtl" : "ltr"}>
              {other === "ar" ? "العربية" : "English"}
            </span>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem className={item} data-act="theme" onSelect={toggleTheme}>
          {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          {t(dark ? "Light theme" : "Dark theme")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const Slot = createContext<{ element: HTMLElement | null } | null>(null)

export const useInFocusShell = () => !!useContext(Slot)

/** Puts its children (a progress bar and count) into the top bar of the enclosing FocusShell. */
export function FocusStatus({ children }: { children: ReactNode }) {
  const slot = useContext(Slot)
  if (!slot) return <>{children}</>
  return slot.element ? createPortal(children, slot.element) : null
}

export interface FocusShellProps {
  /** Where ✕ leads, with "#": "#/practice". */
  exitHref: string
  title: string
  /** E.g. the lesson's stepper: centered on wide screens, under the title on narrow ones. */
  nav?: ReactNode
  /** session: 720px of content; lesson: 1120px. */
  width?: "session" | "lesson"
  children: ReactNode
}

export function FocusShell({ exitHref, title, nav, width = "session", children }: FocusShellProps) {
  const { t } = useI18n()
  const [element, setElement] = useState<HTMLElement | null>(null)
  return (
    <Slot.Provider value={{ element }}>
      <div className="focus-shell flex min-h-dvh flex-col">
        <header className="sticky top-0 z-40 border-b bg-background">
          <div className="focus-bar mx-auto w-full max-w-[1168px] px-2 sm:px-4 lg:px-6">
            <Button asChild variant="ghost" size="icon" className="session-exit my-1.5 size-11 [grid-area:exit] short:my-0.5">
              <a href={exitHref} aria-label={t("Exit")} title={t("Exit")}>
                <X aria-hidden="true" className="size-5" />
              </a>
            </Button>
            <h1 className="truncate text-sm font-semibold [grid-area:title] sm:text-base">{title}</h1>
            <div ref={setElement} className="min-w-0 px-2 pb-2.5 [grid-area:status] empty:hidden lg:w-full lg:max-w-64 lg:justify-self-end lg:p-0 short:w-28 short:p-0 short:lg:w-48" />
            {nav && <div className="pb-2 [grid-area:nav] lg:py-2 short:p-0">{nav}</div>}
            <ColorKeyButton compact className="[grid-area:colors]" />
            <MoreMenu className="[grid-area:more]" />
          </div>
        </header>
        <main id="app" tabIndex={-1} className={cn("mx-auto flex w-full flex-1 flex-col px-4 pt-4 outline-none sm:px-6 short:pt-1.5", width === "lesson" ? "max-w-[1168px]" : "max-w-[768px]")}>
          {children}
        </main>
      </div>
    </Slot.Provider>
  )
}

/** The bar that stays at the bottom of a focus page: Back / Continue, or the answer controls.
 *  Put it last in the page's flex column (FocusShell's main is one). */
export function BottomBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn(
      "bottom-bar sticky bottom-0 z-30 mt-auto bg-background pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] short:pt-1.5 short:pb-[max(0.375rem,env(safe-area-inset-bottom))]",
      // the line and the background reach both edges of the window
      "before:absolute before:inset-y-0 before:left-1/2 before:-z-10 before:w-screen before:-translate-x-1/2 before:border-t before:border-border before:bg-background",
      className,
    )}>
      {children}
    </div>
  )
}
