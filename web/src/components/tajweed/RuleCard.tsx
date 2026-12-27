/* The facts of one rule: Arabic name, letters, length, how to spot it, its colors. */
import type { ReactNode } from "react"
import type { Lesson } from "@/engine/data"
import { useI18n } from "@/lib/i18n"
import { Rich } from "@/lib/rich"
import { cn } from "@/lib/utils"
import { RuleChips } from "./RuleChip"

/** Rules of levels 1 to 5 without a color are spotted by their letters; the card says so. */
export const hasNoColor = (l: Lesson) => !l.colors.length && l.level > 0 && l.level < 6 && l.id !== "ra-rules"

const hasLength = (l: Lesson) => !!l.counts && l.counts !== "—"

/** Letters, length or a way to spot it. */
export const hasDetails = (l: Lesson) => !!(l.letters || l.spot) || hasLength(l)

/** False for lessons with nothing to put beside the text (overviews, surahs): pages then show no card. */
export const hasFacts = (l: Lesson) => hasDetails(l) || l.colors.length > 0

/** "ي ن م و" is a set of letters; "All letters except ب and م" is a sentence. */
const isLetterSet = (letters: string) => letters.split(/\s+/).every((part) => part.replace(/[\u064B-\u065F\u0670]/g, "").length === 1)

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="px-4 py-3">
      <dt className="text-xs font-medium text-muted-foreground">{term}</dt>
      <dd className="mt-1 text-sm leading-relaxed">{children}</dd>
    </div>
  )
}

function Letters({ letters }: { letters: string }) {
  if (!isLetterSet(letters))
    return (
      <span className="text-base font-semibold">
        <Rich>{letters}</Rich>
      </span>
    )
  return (
    // as wide as its letters, so it starts where the label does; a longer set wraps right to left
    <ul className="letters mt-1 flex w-fit max-w-full flex-wrap gap-1 text-2xl" lang="ar" dir="rtl">
      {letters.split(/\s+/).map((letter, i) => (
        <li key={i} className="grid h-11 min-w-8 place-items-center rounded-md bg-muted px-1 leading-[1.4]">
          {letter}
        </li>
      ))}
    </ul>
  )
}

export interface RuleCardProps {
  lesson: Lesson
  className?: string
  /** E.g. "hidden" where the page already shows the colors. */
  colorsClassName?: string
  /** Where the page has just shown the Arabic name. */
  hideName?: boolean
  /** Inside another box (the fold on phones): no frame and no Arabic name. */
  bare?: boolean
}

export function RuleCard({ lesson, className, colorsClassName, hideName, bare }: RuleCardProps) {
  const { t } = useI18n()
  const noColor = hasNoColor(lesson)
  const length = hasLength(lesson)
  const name = !bare && !hideName
  return (
    <div className={cn("rule-card", !bare && "overflow-hidden rounded-xl border bg-card", className)}>
      {name && (
        <p className="px-4 py-2 text-center font-quran text-3xl leading-[2]" lang="ar" dir="rtl">
          {lesson.arabic}
        </p>
      )}
      {(lesson.letters || length || lesson.spot) && (
        <dl className={cn("divide-y", name && "border-t")}>
          {lesson.letters && (
            <Fact term={lesson.letters_label || t("Letters")}>
              <Letters letters={lesson.letters} />
            </Fact>
          )}
          {length && (
            <Fact term={t("Length")}>
              <span className="text-base font-semibold">
                <Rich>{lesson.counts}</Rich>
              </span>
            </Fact>
          )}
          {lesson.spot && (
            <Fact term={t("How to spot it")}>
              <Rich>{lesson.spot}</Rich>
            </Fact>
          )}
        </dl>
      )}
      {(lesson.colors.length > 0 || noColor) && (
        <div className={cn("border-t px-4 py-3", colorsClassName)}>
          <RuleChips ids={lesson.colors} />
          {noColor && <p className="text-sm text-muted-foreground">{t("This rule has no color in the Mushaf: you spot it by its letters.")}</p>}
        </div>
      )}
    </div>
  )
}
