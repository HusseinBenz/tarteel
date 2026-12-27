import { getCourse, type Card } from "@/engine/data"
import { useI18n } from "@/lib/i18n"
import { DRILL_NAMES } from "@/lib/titles"

/** What kind of card this is, and where it comes from. */
export function KindLabel({ card, hideSource }: { card: Card; hideSource?: boolean }) {
  const { lang, t } = useI18n()
  const { D } = getCourse(lang)
  const source = hideSource
    ? null
    : card.lesson
      ? D.lessons[card.lesson].title
      : card.t === "s"
        ? D.symbols.find((g) => g.id === card.group)?.title
        : null
  return (
    <p className="kind text-center text-xs font-medium text-muted-foreground">
      <span>{t(DRILL_NAMES[card.t])}</span>
      {source && (
        <>
          <span aria-hidden="true" className="mx-1.5">
            ·
          </span>
          <span>{source}</span>
        </>
      )}
    </p>
  )
}
