/* The course: eight levels as an accordion, the current one (or #/learn/N) open, and a filter. */
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Search, X } from "lucide-react"
import { Accordion } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { getCourse } from "@/engine/data"
import { currentLevel, lessonsDone, nextLesson } from "@/engine/progress"
import { useStore } from "@/engine/store"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { count } from "@/lib/plural"
import { LevelItem } from "./LevelItem"
import { matches, normalize } from "./search"

/** What Learn looked like, kept for each history entry: Back returns to it. */
interface Visit {
  open: string[]
  filterOpen: string[]
  query: string
  y: number
}
const visits = new Map<string, Visit>()
const entry = () => (history.state as { learn?: string } | null)?.learn

/** This history entry's key, given to it on the first visit. */
function visitKey(): string {
  let key = entry()
  if (!key) {
    key = Date.now().toString(36) + Math.random().toString(36).slice(2)
    try {
      history.replaceState({ ...history.state, learn: key }, "")
    } catch {
      /* some file:// browsers: Back then opens Learn afresh */
    }
  }
  return key
}

/** Bring a level below the top bar, unless it is the first or already fits on the screen. */
function reveal(level: number, always: boolean) {
  const item = document.getElementById("level-" + level)
  if (!item || !item.previousElementSibling) return
  if (always || item.getBoundingClientRect().bottom > window.innerHeight - 64) item.scrollIntoView({ block: "start" })
}

export function LearnPage({ level }: { level?: number }) {
  const { lang, t, tx } = useI18n()
  useStore()
  const { D, lessonOrder } = getCourse(lang)
  const next = nextLesson()
  const done = lessonsDone()
  const total = lessonOrder.length

  const [returned] = useState(() => visits.get(entry() ?? ""))
  const [open, setOpen] = useState(() => returned?.open ?? [String(level ?? currentLevel())])
  const [query, setQuery] = useState(() => returned?.query ?? "")
  // While filtering, every matching level opens; the levels open before stay remembered.
  const [filterOpen, setFilterOpen] = useState<string[]>(() => returned?.filterOpen ?? [])
  const q = normalize(query).trim()
  const shown = D.levels.map((l) => l.lessons.filter((id) => matches(id, q)))
  const found = shown.reduce((n, ids) => n + ids.length, 0)
  const lastShown = shown.reduce((last, ids, i) => (ids.length ? i : last), -1)

  function search(value: string) {
    setQuery(value)
    const nq = normalize(value).trim()
    if (nq) setFilterOpen(D.levels.filter((l) => l.lessons.some((id) => matches(id, nq))).map((l) => String(l.level)))
  }

  // Another address while the page is up (#/learn/2 → #/learn/3): open that level.
  const [address, setAddress] = useState(level)
  if (address !== level) {
    const back = visits.get(entry() ?? "")
    setAddress(level)
    setOpen(back?.open ?? [String(level ?? currentLevel())])
    setFilterOpen(back?.filterOpen ?? [])
    setQuery(back?.query ?? "")
  }

  const view = useRef({ open, filterOpen, query })
  view.current = { open, filterOpen, query }
  const remember = useRef(() => {})
  const mounted = useRef(false)
  useLayoutEffect(() => {
    const key = visitKey()
    const back = visits.get(key)
    // After a change of address the other levels are still closing: wait for them.
    const wait = mounted.current ? 260 : 30
    mounted.current = true
    let frame = 0
    let timer = 0
    if (back) {
      window.scrollTo(0, back.y)
      frame = requestAnimationFrame(() => window.scrollTo(0, back.y))
    } else timer = window.setTimeout(() => reveal(level ?? currentLevel(), level !== undefined), wait)
    remember.current = () => {
      // Not once the address has moved on: that scroll belongs to the next page.
      if (location.hash.startsWith("#/learn")) visits.set(key, { ...view.current, y: window.scrollY })
    }
    const scrolled = () => remember.current()
    window.addEventListener("scroll", scrolled, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      window.removeEventListener("scroll", scrolled)
    }
  }, [level])
  useEffect(() => remember.current(), [open, filterOpen, query, level])

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* On wide screens the sidebar already shows the course progress. */}
        <div className="learn-progress space-y-2 lg:hidden">
          <p className="text-sm font-medium tabular-nums">{tx("{n} of {total} lessons", { n: done, total })}</p>
          <Progress value={total ? (100 * done) / total : 0} aria-label={t("Course progress")} />
        </div>
        <p className="hidden text-sm text-muted-foreground lg:block">{t("Follow the levels in order, or jump to what you need. Nothing is locked.")}</p>
        <div role="search" className="relative w-full lg:w-80 lg:shrink-0">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="lesson-search"
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && query) {
                e.preventDefault()
                search("")
              }
            }}
            placeholder={t("Find a lesson or rule")}
            aria-label={t("Find a lesson or rule")}
            autoComplete="off"
            className="h-11 ps-9 pe-11 lg:h-10 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute end-0 top-1/2 -translate-y-1/2"
              aria-label={t("Clear search")}
              onClick={() => {
                search("")
                document.getElementById("lesson-search")?.focus()
              }}
            >
              <X aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
      <p className="sr-only" role="status">
        {q && found > 0 ? count(lang, found, "1 lesson matches", "{n} lessons match") : ""}
      </p>
      <p id="search-empty" className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground" hidden={found > 0} role="status">
        {t("No lessons match your search.")}
      </p>
      <section aria-labelledby="levels-title">
        <h2 id="levels-title" className="sr-only">
          {t("Levels")}
        </h2>
        <Accordion
          type="multiple"
          value={q ? filterOpen : open}
          onValueChange={q ? setFilterOpen : setOpen}
          // No height animation while typing: the lists change under it.
          className={cn("overflow-hidden rounded-xl border", q && "[&_[data-slot=accordion-content]]:animate-none!", !found && "hidden")}
        >
          {D.levels.map((l, i) => (
            <LevelItem key={l.level} level={l} next={next} shown={shown[i]} filtering={!!q} last={i === lastShown} />
          ))}
        </Accordion>
      </section>
    </div>
  )
}
