/* Ctrl/⌘ K: lessons, signs, colors and pages, in English or Arabic. Matching and ranking are
 * ours (match.ts), so cmdk's own filter is off. */
import { useEffect, useRef, useState, type ReactNode } from "react"
import { Info, Settings, X } from "lucide-react"
import { DESTINATIONS } from "@/components/layout/nav"
import { Button } from "@/components/ui/button"
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { getCourse } from "@/engine/data"
import { nextLesson } from "@/engine/progress"
import { useStore } from "@/engine/store"
import { openSheet } from "@/features/reference/sheet-history"
import { useReturnFocus } from "@/features/reference/use-return-focus"
import { useI18n } from "@/lib/i18n"
import { navigate } from "@/lib/router"
import { colorEntry, lessonEntry, score, signEntry } from "./match"

/** Other words people may type for a page; the page's own name is matched in both languages too. */
const PAGES = [
  ...DESTINATIONS.map((d) => ({ to: d.to, label: d.label, icon: d.icon, words: [] as string[] })),
  { to: "/settings", label: "Settings", icon: Settings, words: ["language", "theme", "audio", "speed", "backup", "offline", "اللغة", "المظهر", "الصوت", "نسخة احتياطية"] },
  { to: "/about", label: "About", icon: Info, words: ["credits", "teacher", "المصادر", "الشكر"] },
]
const PAGE_WORDS: Record<string, string[]> = {
  "/": ["home", "الرئيسية"],
  "/learn": ["course", "lessons", "levels", "الدروس", "المنهج"],
  "/practice": ["review", "drill", "cards", "مراجعة"],
  "/reference": ["rules", "signs", "colors", "الأحكام", "العلامات", "الألوان"],
}

interface Result {
  key: string
  score: number
  run: () => void
  /** Where it leads, to know whether the focus should come back. */
  to: string
  content: ReactNode
}
interface Group {
  heading: string
  items: Result[]
}

// on the narrowest phones the name in the interface language needs the whole row
const arabic = "max-w-[40%] shrink-0 truncate font-quran text-lg leading-8 text-muted-foreground max-[359px]:hidden"

function Name({ title, sub }: { title: string; sub?: string }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="line-clamp-2">{title}</span>
      {sub && <span className="truncate text-xs text-muted-foreground">{sub}</span>}
    </span>
  )
}

function Panel({ onPick, onClose }: { onPick: (result: Result) => void; onClose: () => void }) {
  const { lang, t, tx } = useI18n()
  useStore() // the next lesson follows progress
  const [query, setQuery] = useState("")
  const [picked, setPicked] = useState("")
  const list = useRef<HTMLDivElement>(null)
  const { D } = getCourse(lang)
  const typed = query.trim()

  const lesson = (id: string, rank: number): Result => {
    const l = D.lessons[id]
    return {
      key: "lesson:" + id,
      score: rank,
      to: "/lesson/" + id,
      run: () => navigate("/lesson/" + id),
      content: (
        <>
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-muted text-xs font-medium tabular-nums" aria-hidden="true">
            {l.level}.{l.n}
          </span>
          <Name title={l.title} sub={l.meaning} />
          {l.arabic !== l.title && (
            <span className={arabic} lang="ar" dir="rtl">
              {l.arabic}
            </span>
          )}
        </>
      ),
    }
  }

  const pages = (rank: (p: (typeof PAGES)[number]) => number): Result[] =>
    PAGES.map((p) => ({
      key: "page:" + p.to,
      score: rank(p),
      to: p.to,
      run: () => navigate(p.to),
      content: (
        <>
          <span className="grid size-9 shrink-0 place-items-center" aria-hidden="true">
            <p.icon />
          </span>
          <Name title={t(p.label)} />
        </>
      ),
    }))

  let groups: Group[]
  if (!typed) {
    const next = nextLesson()
    groups = [...(next ? [{ heading: "Next lesson", items: [lesson(next, 1)] }] : []), { heading: "Pages", items: pages(() => 1) }]
  } else {
    groups = [
      { heading: "Lessons", items: getCourse().lessonOrder.map((id) => lesson(id, score(query, lessonEntry(id)))) },
      {
        heading: "Signs",
        items: D.symbols.flatMap((g) =>
          g.items.map((s) => ({
            key: "sign:" + s.id,
            score: score(query, signEntry(s.id)),
            to: "/reference/signs/" + s.id,
            run: () => openSheet("/reference/signs/" + s.id, "/reference/signs"),
            content: (
              <>
                <span className="grid size-9 shrink-0 place-items-center rounded-md border font-quran text-3xl leading-none" lang="ar" dir="rtl" aria-hidden="true">
                  {s.glyph}
                </span>
                <Name title={s.name} sub={s.action} />
              </>
            ),
          })),
        ),
      },
      {
        heading: "Colors",
        items: D.legend.map((r) => ({
          key: "color:" + r.id,
          score: score(query, colorEntry(r.id)),
          to: "/lesson/" + r.lesson,
          run: () => navigate("/lesson/" + r.lesson),
          content: (
            <>
              <span className={"grid size-9 shrink-0 place-items-center rounded-md font-quran text-2xl leading-none text-[var(--on-swatch)] bg-" + r.id} lang="ar" aria-hidden="true">
                {r.sample}
              </span>
              <Name title={r.name} sub={r.short} />
              {r.arabic !== r.name && (
                <span className={arabic} lang="ar" dir="rtl">
                  {r.arabic}
                </span>
              )}
            </>
          ),
        })),
      },
      {
        heading: "Pages",
        items: pages((p) =>
          score(query, {
            names: [p.label, window.TarteelI18n?.messages[p.label]],
            other: [...p.words, ...(PAGE_WORDS[p.to] ?? [])],
          }),
        ),
      },
    ]
    for (const g of groups) g.items = g.items.filter((i) => i.score > 0).sort((a, b) => b.score - a.score)
    // The group with the closest match comes first (ties keep the order above). A color only leads
    // to a lesson, so its group gives way to a lesson that matches nearly as well.
    const rank = (g: Group) => g.items[0].score - (g.heading === "Colors" ? 1.5 : 0)
    groups = groups.filter((g) => g.items.length).sort((a, b) => rank(b) - rank(a))
  }

  const all = groups.flatMap((g) => g.items)
  const value = all.some((i) => i.key === picked) ? picked : (all[0]?.key ?? "")
  useEffect(() => {
    if (list.current) list.current.scrollTop = 0
  }, [query])

  return (
    <Command
      shouldFilter={false}
      loop
      vimBindings={false}
      label={t("Search lessons, signs and colors")}
      value={value}
      onValueChange={setPicked}
      className="min-h-0 **:data-[slot=command-input-wrapper]:h-14 **:data-[slot=command-input-wrapper]:flex-1 **:data-[slot=command-input-wrapper]:border-0"
    >
      <div className="flex items-center border-b pe-2">
        <CommandInput
          value={query}
          onValueChange={(q) => {
            setQuery(q)
            setPicked("")
          }}
          placeholder={t("Search in English or Arabic")}
          className="h-12 text-base outline-none!"
        />
        <Button type="button" variant="ghost" size="icon" className="size-11 sm:hidden" onClick={onClose} aria-label={t("Close")}>
          <X aria-hidden="true" />
        </Button>
        <kbd className="me-2 hidden sm:block" dir="ltr">
          Esc
        </kbd>
      </div>
      <CommandList ref={list} label={t("Search results")} className="max-h-none min-h-0 flex-1 overscroll-contain pb-2">
        {!all.length && (
          <div className="search-none px-6 py-10 text-center" role="status">
            <p className="font-medium">{tx("Nothing matches “{q}”.", { q: typed })}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("Try a rule, a sign, a color or a page, in English or Arabic.")}</p>
          </div>
        )}
        {groups.map((g) => (
          <CommandGroup key={g.heading} heading={t(g.heading)} className="px-2 pt-2">
            {g.items.map((item) => (
              <CommandItem key={item.key} value={item.key} data-result={item.key} onSelect={() => onPick(item)} className="min-h-13 cursor-pointer gap-3 rounded-md px-2 py-1.5">
                {item.content}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
      <p className="sr-only" aria-live="polite">
        {typed && all.length ? tx("{n} results", { n: all.length }) : ""}
      </p>
    </Command>
  )
}

export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useI18n()
  const focus = useReturnFocus()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="search-dialog top-3 flex max-h-[min(34rem,calc(100dvh-1.5rem))] translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:top-[12vh] sm:max-h-[min(34rem,76vh)] sm:max-w-xl"
        {...focus.props}
      >
        <DialogTitle className="sr-only">{t("Search")}</DialogTitle>
        <DialogDescription className="sr-only">{t("Search lessons, signs and colors")}</DialogDescription>
        <Panel
          onClose={() => onOpenChange(false)}
          onPick={(result) => {
            // Somewhere else: the new page or sheet takes the focus, not the search button.
            if (location.hash.replace(/^#/, "") !== result.to && !(result.to === "/" && !location.hash)) focus.leave()
            onOpenChange(false)
            result.run()
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
