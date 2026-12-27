/* The current level's lessons in one glance, with "You are here" on the next one. */
import { useEffect, useRef } from "react"
import { Check } from "lucide-react"
import { getCourse } from "@/engine/data"
import { currentLevel, lessonDone, nextLesson } from "@/engine/progress"
import { useI18n } from "@/lib/i18n"
import { Link } from "@/lib/router"
import { Rich } from "@/lib/rich"
import { cn } from "@/lib/utils"

export function LevelStrip() {
  const { lang, t } = useI18n()
  const { D } = getCourse(lang)
  const next = nextLesson()
  const level = D.levels.find((l) => l.level === currentLevel())
  const list = useRef<HTMLOListElement>(null)

  // Narrow screens scroll the strip sideways: start at the current lesson, without moving the page.
  useEffect(() => {
    const box = list.current
    const here = box?.querySelector<HTMLElement>("[data-here]")
    if (!box || !here) return
    const a = box.getBoundingClientRect()
    const b = here.getBoundingClientRect()
    box.scrollBy({ left: b.left + b.width / 2 - (a.left + a.width / 2) })
  }, [lang, next])

  // Nothing to place once every lesson is done: the plan already points to Learn.
  if (!level || !next) return null
  return (
    <section aria-labelledby="level-title" className="level-strip">
      <div className="flex items-center justify-between gap-4">
        <h2 id="level-title" className="min-w-0 text-base font-semibold">
          {t("Level " + level.level)} · <Rich>{level.title}</Rich>
        </h2>
        <Link to={"/learn/" + level.level} className="inline-flex min-h-11 shrink-0 items-center rounded-sm text-sm font-medium underline underline-offset-4">
          {t("Open in Learn")}
        </Link>
      </div>
      <ol ref={list} className="relative -mx-4 mt-1 flex snap-x gap-2 overflow-x-auto px-4 pt-1 pb-3 sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] sm:overflow-visible sm:px-0">
        {level.lessons.map((id) => {
          const lesson = D.lessons[id]
          const done = lessonDone(id)
          const here = id === next
          return (
            <li key={id} data-here={here ? "" : undefined} className="flex w-32 shrink-0 snap-center sm:w-auto">
              <Link
                to={"/lesson/" + id}
                aria-current={here ? "step" : undefined}
                className={cn("flex w-full flex-col items-start gap-2 rounded-lg border p-3 hover:bg-accent", here && "border-2 border-foreground p-[calc(0.75rem-1px)]")}
              >
                <span
                  className={cn(
                    "grid size-7 place-items-center rounded-full border text-xs font-semibold tabular-nums",
                    done && "border-foreground bg-foreground text-background",
                    !done && !here && "text-muted-foreground",
                  )}
                >
                  {done ? (
                    <>
                      <Check className="size-3.5" aria-hidden="true" />
                      <span className="sr-only">{t("Done")}</span>
                    </>
                  ) : (
                    lesson.n
                  )}
                </span>
                <span className={cn("text-sm leading-5", here ? "font-semibold" : done ? "text-muted-foreground" : "")}>
                  <Rich>{lesson.title}</Rich>
                </span>
                {here && <span className="mt-auto rounded-full bg-foreground px-2 py-0.5 text-xs font-medium text-background">{t("You are here")}</span>}
              </Link>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
