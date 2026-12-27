import { useEffect, useMemo, useRef, useState } from "react"
import { Direction } from "radix-ui"
import { AppShell } from "@/components/layout/AppShell"
import { ErrorBoundary } from "@/components/layout/ErrorBoundary"
import { ShellUIContext, type ShellUI } from "@/components/layout/shell-context"
import { Toaster } from "@/components/layout/Toaster"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useStore } from "@/engine/store"
import { getAudio, handleAudioClick, onAudio } from "@/lib/audio"
import { useI18n } from "@/lib/i18n"
import { useBackToClose } from "@/lib/overlay"
import { useRoute, type RouteInfo } from "@/lib/router"
import { useThemeSync } from "@/lib/theme"
import { routeTitle } from "@/lib/titles"
import { toast } from "@/lib/toast"
import { AboutPage } from "@/features/about/AboutPage"
import { LearnPage } from "@/features/learn/LearnPage"
import { LessonPage } from "@/features/lesson/LessonPage"
import { DeckPage } from "@/features/practice/DeckPage"
import { DrillPage } from "@/features/practice/DrillPage"
import { PracticePage } from "@/features/practice/PracticePage"
import { ColorKeySheet } from "@/features/reference/ColorKeySheet"
import { ReferencePage } from "@/features/reference/ReferencePage"
import { SearchDialog } from "@/features/search/SearchDialog"
import { SettingsPage } from "@/features/settings/SettingsPage"
import { TodayPage } from "@/features/today/TodayPage"

function Page({ route }: { route: RouteInfo }) {
  switch (route.name) {
    case "today":
      return <TodayPage />
    case "learn":
      return <LearnPage level={route.level} />
    case "lesson":
      return <LessonPage id={route.id} step={route.step} />
    case "practice":
      return <PracticePage />
    case "deck":
      return <DeckPage deckId={route.deckId} />
    case "drill":
      return <DrillPage type={route.type} />
    case "reference":
      return <ReferencePage tab={route.tab} signId={route.signId} />
    case "settings":
      return <SettingsPage />
    case "about":
      return <AboutPage />
  }
}

export function App() {
  const route = useRoute()
  const { lang, dir, t } = useI18n()
  const speed = useStore().settings.speed
  const [search, setSearch] = useState(false)
  const [colors, setColors] = useState(false)
  const ui = useMemo<ShellUI>(() => ({ openSearch: () => setSearch(true), openColors: () => setColors(true) }), [])

  useThemeSync()
  useBackToClose(search || colors, () => {
    setSearch(false)
    setColors(false)
  })
  useEffect(() => getAudio().setRate(speed), [speed])

  useEffect(() => {
    document.addEventListener("click", handleAudioClick)
    const off = onAudio((name) => {
      if (name === "error") toast("Could not play the audio")
      else if (name === "mic-denied") toast("The microphone is not available. Allow it in your browser to record.")
    })
    const keys = (e: KeyboardEvent) => {
      // e.code, so the shortcut also works on an Arabic keyboard layout.
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.code === "KeyK" || e.key.toLowerCase() === "k")) {
        e.preventDefault()
        setSearch((open) => !open)
      }
    }
    document.addEventListener("keydown", keys)
    return () => {
      document.removeEventListener("click", handleAudioClick)
      document.removeEventListener("keydown", keys)
      off()
    }
  }, [])

  useEffect(() => {
    const title = route.name === "today" ? "" : routeTitle(route, lang)
    document.title = (title ? title + " · " : "") + t("Tarteel")
  }, [route, lang, t])

  // Overlays close on navigation, and a new page takes the focus.
  const place = route.viewKey + (route.name === "lesson" ? ":" + route.step : "")
  const previous = useRef(place)
  useEffect(() => {
    setSearch(false)
    setColors(false)
  }, [route.path])
  useEffect(() => {
    if (previous.current === place) return
    previous.current = place
    document.getElementById("app")?.focus({ preventScroll: true })
  }, [place])

  const page = (
    <ErrorBoundary key={route.viewKey}>
      <Page route={route} />
    </ErrorBoundary>
  )
  return (
    <Direction.DirectionProvider dir={dir}>
      <TooltipProvider>
        <ShellUIContext.Provider value={ui}>
          <a
            href="#app"
            className="skip sr-only z-[70] rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:start-2 focus:top-2"
            onClick={(e) => {
              e.preventDefault() // "#app" is not a route
              document.getElementById("app")?.focus()
            }}
          >
            {t("Skip to content")}
          </a>
          {route.layout === "browse" ? <AppShell>{page}</AppShell> : page}
          <SearchDialog open={search} onOpenChange={setSearch} />
          <ColorKeySheet open={colors} onOpenChange={setColors} />
          <Toaster />
        </ShellUIContext.Provider>
      </TooltipProvider>
    </Direction.DirectionProvider>
  )
}
