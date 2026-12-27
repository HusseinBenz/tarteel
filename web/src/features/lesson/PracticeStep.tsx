/* Try it: one sitting of the lesson's cards, ending in "Lesson complete". */
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { getCourse, type Lesson } from "@/engine/data"
import { getState, markDone } from "@/engine/store"
import { SessionView } from "@/features/session/SessionView"
import { useI18n } from "@/lib/i18n"
import { Link } from "@/lib/router"
import { CompleteActions, CompleteHeading, CompleteNote } from "./LessonComplete"
import { LessonContext } from "./LessonContext"

export function PracticeStep({ lesson }: { lesson: Lesson }) {
  const { lang, t } = useI18n()
  const { cardById } = getCourse(lang)
  // Read once: the sitting keeps its cards.
  const [ids] = useState(() => lesson.cards.filter((c) => getState().settings.types[cardById[c].t]))
  const noCards = !lesson.cards.length
  const [sitting, setSitting] = useState(0)
  useEffect(() => {
    if (noCards) markDone(lesson.id)
  }, [])

  if (noCards)
    return (
      // laid out like the summary of a sitting
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-5 py-6 text-center">
        <LessonContext lesson={lesson} />
        <CompleteHeading lesson={lesson} />
        <div className="flex w-full flex-col items-center gap-3 border-y py-4">
          <p className="text-muted-foreground">{t("This lesson has no flashcards.")}</p>
          {lesson.practice_link && (
            <Button asChild variant="outline" className="h-11">
              <Link to="/practice/symbols-stop-signs">{t("Practice stop signs")}</Link>
            </Button>
          )}
        </div>
        <CompleteActions lesson={lesson} />
      </div>
    )

  // Filtered to nothing: say so, and leave the lesson unfinished.
  if (!ids.length)
    return (
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 py-6 text-center">
        <LessonContext lesson={lesson} />
        <p className="text-balance">{t("No cards match your filters. Enable card types to practice this lesson.")}</p>
        <Button asChild className="h-11">
          <Link to="/settings">{t("Open settings")}</Link>
        </Button>
      </div>
    )

  return (
    <div className="lesson-practice flex flex-1 flex-col">
      <LessonContext lesson={lesson} className="mb-2 text-center short:mb-1 short:line-clamp-1 short:text-xs short:leading-5" />
      <SessionView
        key={sitting}
        ids={ids}
        title={lesson.title}
        exitHref={`#/lesson/${lesson.id}/see`}
        onFinish={() => markDone(lesson.id)}
        heading={t("Lesson complete")}
        footer={
          <>
            {/* under the figures of the sitting, whose title already says "Lesson complete" */}
            <div className="lesson-complete flex flex-col items-center gap-2 text-center">
              <CompleteNote lesson={lesson} />
            </div>
            <CompleteActions lesson={lesson} onAgain={() => setSitting(sitting + 1)} />
          </>
        }
      />
    </div>
  )
}
