/* Where this lesson sits in the course and what its rule means, in one line on every step. */
import type { Lesson } from "@/engine/data"
import { getCourse } from "@/engine/data"
import { useI18n } from "@/lib/i18n"
import { Link } from "@/lib/router"
import { Rich } from "@/lib/rich"
import { cn } from "@/lib/utils"

/** meaning: false where the line under it already says it. */
export function LessonContext({ lesson, meaning = true, className }: { lesson: Lesson; meaning?: boolean; className?: string }) {
  const { lang, t } = useI18n()
  const level = getCourse(lang).D.levels.find((l) => l.level === lesson.level)!
  return (
    <p className={cn("lesson-context text-sm leading-6 text-muted-foreground", className)}>
      {/* the padding is for the finger; the line stays as tall as its text */}
      <Link to={"/learn/" + lesson.level} className="rounded-sm py-2 font-medium underline underline-offset-4 hover:text-foreground">
        {t("Level " + lesson.level)} · <Rich>{level.title}</Rich>
      </Link>
      {meaning && (
        <>
          {" · "}
          <Rich>{lesson.meaning}</Rich>
        </>
      )}
    </p>
  )
}
