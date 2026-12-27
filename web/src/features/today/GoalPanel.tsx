/* The side panel: goal ring, streak, the last seven days and this week's recall. */
import { Check } from "lucide-react"
import { ProgressRing } from "@/components/tajweed"
import { getCourse } from "@/engine/data"
import { dayKey, lastDays, learnedIn, recall, reviewsToday, streak } from "@/engine/srs"
import { getState } from "@/engine/store"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { count } from "@/lib/plural"

function Week() {
  const { lang, t, tx } = useI18n()
  const locale = lang === "ar" ? "ar" : "en"
  const short = new Intl.DateTimeFormat(locale, { weekday: "narrow" })
  const days = lastDays(7).map((day, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - i))
    return { key: dayKey(date), letter: short.format(date), on: day.reviews > 0, today: i === 6 }
  })
  const active = days.filter((d) => d.on).length
  return (
    <div>
      <h3 className="text-sm text-muted-foreground">{t("Last 7 days")}</h3>
      <div className="mt-2 flex max-w-72 justify-between gap-1" role="img" aria-label={tx("Days practiced in the last 7: {n}", { n: active })}>
        {days.map((d) => (
          <span key={d.key} className="flex flex-col items-center gap-1" aria-hidden="true">
            <span
              className={cn(
                "grid size-8 place-items-center rounded-full border",
                d.on && "border-foreground bg-foreground text-background",
                !d.on && d.today && "border-2 border-dashed border-muted-foreground",
              )}
            >
              {d.on && <Check className="size-4" />}
            </span>
            <span className={cn("text-xs", d.today ? "font-bold" : "text-muted-foreground")}>{d.letter}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

export function GoalPanel() {
  const { lang, t, tx } = useI18n()
  const done = reviewsToday()
  const goal = getState().settings.goal || 20
  const run = streak()
  const kept = recall()
  const learned = learnedIn(getCourse().deckById.all.cards)
  return (
    <section aria-labelledby="goal-title" className="goal-panel space-y-5 lg:pt-1">
      <div className="flex items-center gap-4">
        <ProgressRing value={done / goal} label={done + "/" + goal} size={88} />
        <div className="min-w-0">
          <h2 id="goal-title" className="text-base font-semibold">
            {t("Today’s goal")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {run ? count(lang, run, "1 day in a row", "{n} days in a row") : t("Practice today to start a streak")}
          </p>
        </div>
      </div>
      <Week />
      <dl className="grid grid-cols-2 gap-4 border-t pt-4">
        <div className="flex flex-col gap-1">
          <dt className="text-sm text-muted-foreground">{t("Recall this week")}</dt>
          {kept === "—" ? (
            <dd className="text-sm">{t("Shown after 5 reviews")}</dd>
          ) : (
            <dd className="text-xl font-semibold tabular-nums">
              <bdi dir="ltr">{kept}</bdi>
            </dd>
          )}
        </div>
        <div className="cards-learned flex flex-col gap-1">
          <dt className="text-sm text-muted-foreground">{t("Cards learned")}</dt>
          <dd className="text-xl font-semibold tabular-nums">{learned}</dd>
        </div>
      </dl>
    </section>
  )
}
