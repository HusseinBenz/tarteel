/* "Lesson complete": what was done, and the one next step. Two blocks, so that the summary of the
 * sitting can sit between them and the whole reads as a single screen. */
import { ArrowRight } from "lucide-react"
import { Noor } from "@/components/tajweed"
import { Button } from "@/components/ui/button"
import { getCourse, type Lesson } from "@/engine/data"
import { lessonDone } from "@/engine/progress"
import { useStore } from "@/engine/store"
import { useI18n } from "@/lib/i18n"
import { Link } from "@/lib/router"

/** The lesson is marked as done, and whether that was the end of its level. */
export function CompleteNote({ lesson }: { lesson: Lesson }) {
  const { lang, tx } = useI18n()
  useStore() // the level is complete once this lesson is marked done
  const level = getCourse(lang).D.levels.find((l) => l.level === lesson.level)!
  const levelDone = level.lessons.every(lessonDone)
  const lastOfLevel = level.lessons[level.lessons.length - 1] === lesson.id
  return (
    <>
      <p className="text-muted-foreground">{tx("{t} is marked as done.", { t: lesson.title })}</p>
      {(levelDone || lastOfLevel) && (
        <p className="level-complete font-medium">{levelDone ? tx("That completes Level {n}: {t}.", { n: level.level, t: level.title }) : tx("That was the last lesson of Level {n}.", { n: level.level })}</p>
      )}
    </>
  )
}

export function CompleteHeading({ lesson }: { lesson: Lesson }) {
  const { t } = useI18n()
  return (
    <div data-complete="heading" className="lesson-complete order-first flex flex-col items-center gap-2 text-center">
      <Noor size={64} />
      <h2 className="text-2xl font-semibold">{t("Lesson complete")}</h2>
      <CompleteNote lesson={lesson} />
    </div>
  )
}

export function CompleteActions({ lesson, onAgain }: { lesson: Lesson; onAgain?: () => void }) {
  const { lang, t, tx } = useI18n()
  const { D, lessonOrder } = getCourse(lang)
  const next = lessonOrder[lessonOrder.indexOf(lesson.id) + 1]
  return (
    <div data-complete="actions" className="flex w-full flex-col items-center gap-1">
      <Button asChild className="h-auto min-h-12 w-full max-w-sm px-6 py-2 text-center text-base whitespace-normal">
        <Link to={next ? "/lesson/" + next : "/learn"}>
          <span>{next ? tx("Next lesson: {t}", { t: D.lessons[next].title }) : t("Back to the course")}</span>
          <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
        </Link>
      </Button>
      <div className="flex flex-wrap justify-center">
        {onAgain && (
          <Button type="button" variant="link" className="h-11" data-act="again-session" onClick={onAgain}>
            {t("Practice again")}
          </Button>
        )}
        <Button asChild variant="link" className="h-11">
          <Link to={"/learn/" + lesson.level}>{tx("Back to Level {n}", { n: lesson.level })}</Link>
        </Button>
      </div>
    </div>
  )
}
