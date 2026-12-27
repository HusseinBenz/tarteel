/* One level of the course: the closed row says where it stands, the open one lists its lessons. */
import { Check } from "lucide-react"
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { getCourse, type Level } from "@/engine/data"
import { lessonDone, lessonsDone } from "@/engine/progress"
import { learnedIn } from "@/engine/srs"
import { useI18n } from "@/lib/i18n"
import { Link } from "@/lib/router"
import { Rich } from "@/lib/rich"
import { cn } from "@/lib/utils"

function LessonRow({ id, next }: { id: string; next: boolean }) {
  const { lang, t } = useI18n()
  const lesson = getCourse(lang).D.lessons[id]
  const done = lessonDone(id)
  return (
    <Link
      to={"/lesson/" + id}
      aria-current={next ? "step" : undefined}
      className={cn("lesson-link flex h-full min-h-14 items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-accent", done && "done", next && "next bg-accent ring-1 ring-foreground ring-inset")}
    >
      <span
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold tabular-nums",
          done && "border-foreground bg-foreground text-background",
          next && "border-2 border-foreground",
          !done && !next && "text-muted-foreground",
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
      {/* Narrow screens put the Arabic name under the meaning: beside it, it squeezes both. */}
      <span className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-3">
        <span className="block min-w-0 sm:flex-1">
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="text-sm font-semibold">
              <Rich>{lesson.title}</Rich>
            </span>
            {next && <span className="rounded-full bg-foreground px-2 text-xs leading-5 font-medium text-background">{t("Up next")}</span>}
          </span>
          <span className="block text-sm font-normal text-muted-foreground">
            <Rich>{lesson.meaning}</Rich>
          </span>
        </span>
        {/* In the Arabic edition the title often is the Arabic name already. */}
        {lesson.arabic !== lesson.title && (
          <span className="block shrink-0 sm:max-w-[45%] sm:text-end">
            <span className="ar-inline text-base" lang="ar">
              {lesson.arabic}
            </span>
          </span>
        )}
      </span>
    </Link>
  )
}

interface LevelItemProps {
  level: Level
  next: string | null
  /** The lessons the filter keeps. */
  shown: readonly string[]
  filtering: boolean
  /** The last level on screen: no line under it. */
  last: boolean
}

export function LevelItem({ level, next, shown, filtering, last }: LevelItemProps) {
  const { t, tx } = useI18n()
  const total = level.lessons.length
  const done = lessonsDone(level.lessons)
  const complete = done === total
  const here = !!next && level.lessons.includes(next)
  const status = complete ? "Done" : here ? "You are here" : done ? "In progress" : "Not started"
  const cards = getCourse().deckById["level-" + level.level]?.cards ?? []

  const state = (
    <>
      <span
        className={cn(
          "rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
          here ? "bg-foreground text-background" : "border text-muted-foreground",
          complete && "text-foreground",
        )}
      >
        {t(status)}
      </span>
      <span className="text-sm font-normal text-muted-foreground tabular-nums">
        <bdi dir="ltr" aria-hidden="true">
          {done}/{total}
        </bdi>
        <span className="sr-only">{tx("Lessons done: {n} of {total}", { n: done, total })}</span>
      </span>
    </>
  )

  return (
    <AccordionItem value={String(level.level)} id={"level-" + level.level} className={cn("level-item scroll-mt-16 lg:scroll-mt-20", !shown.length && "hidden", last && "border-b-0")}>
      <AccordionTrigger className="items-center gap-3 rounded-none px-3 py-4 hover:bg-accent/60 hover:no-underline focus-visible:ring-inset focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid sm:gap-4 sm:px-5">
        <span
          aria-hidden="true"
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full border text-sm font-semibold tabular-nums",
            complete && "border-foreground bg-foreground text-background",
            here && "border-2 border-foreground",
          )}
        >
          {complete ? <Check className="size-4" /> : level.level}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base leading-6 font-semibold">
            <span className="sr-only">{t("Level " + level.level)}: </span>
            <Rich>{level.title}</Rich>
          </span>
          <span className="mt-0.5 block text-sm font-normal text-muted-foreground">
            <Rich>{level.tagline}</Rich>
          </span>
          <span className="mt-2 flex items-center gap-2 sm:hidden">{state}</span>
        </span>
        <span className="hidden shrink-0 items-center gap-3 sm:flex">{state}</span>
      </AccordionTrigger>
      <AccordionContent className="border-t bg-card px-1 pt-3 pb-3 sm:px-3 sm:pb-4">
        {cards.length > 0 && (
          <p className="level-cards mb-2 px-3 text-sm text-muted-foreground tabular-nums">
            <bdi dir="ltr">
              {learnedIn(cards)}/{cards.length}
            </bdi>{" "}
            {t("cards learned")}
          </p>
        )}
        {/* The Arabic edition's intro repeats the tagline on some levels. */}
        {!filtering && level.intro !== level.tagline && (
          <p className="mb-3 max-w-prose px-3 text-sm leading-6">
            <Rich>{level.intro}</Rich>
          </p>
        )}
        <ul className="grid gap-1 lg:grid-cols-2 lg:gap-x-3">
          {level.lessons.map((id) => (
            <li key={id} hidden={!shown.includes(id)}>
              <LessonRow id={id} next={id === next} />
            </li>
          ))}
        </ul>
        {!filtering && (
          <div className="mt-3 px-3">
            <Button asChild variant="outline" className="h-11 w-full sm:w-auto lg:h-9">
              <Link to={"/practice/level-" + level.level}>{t("Practice this level")}</Link>
            </Button>
          </div>
        )}
      </AccordionContent>
    </AccordionItem>
  )
}
