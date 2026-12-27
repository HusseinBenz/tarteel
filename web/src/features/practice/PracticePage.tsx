/* #/practice: what is due, one skill at a time, or one level. */
import { useState } from "react"
import { ChevronRight } from "lucide-react"
import { ProgressRing } from "@/components/tajweed"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { getCourse, type CardType } from "@/engine/data"
import { currentLevel, drillIds, lessonsDone } from "@/engine/progress"
import { allowedIds, buildQueue, reviewsToday } from "@/engine/srs"
import { useStore } from "@/engine/store"
import { useI18n } from "@/lib/i18n"
import { Link } from "@/lib/router"
import { DRILL_NAMES } from "@/lib/titles"
import { count } from "@/lib/plural"
import { anywayPool, fromNow, isScoped, nextReviewAt, review, reviewAction, reviewFacts, reviewTitle, sessionSize, type Scope } from "./queues"

const ABOUT: Record<CardType, string> = {
  r: "Read a fragment aloud, then compare with the reciter.",
  i: "Name the rule on the highlighted letters.",
  c: "Answer questions on what each rule means.",
  s: "Name the marks of the Mushaf and what they ask of you.",
  k: "Say which rule each color stands for.",
}

/** The scope the learner picked, kept while the site is open. */
let picked: Scope | null = null

const primary = "h-12 px-6 text-base lg:h-11"

function ReviewCard() {
  const { lang, t, tx } = useI18n()
  const { settings } = useStore()
  const deck = getCourse().deckById.all
  const all = allowedIds(deck)
  const now = review()
  const ready = now.size
  // Nothing from the learner's lessons: new cards of lessons ahead can still be started.
  const ahead = !ready && now.beyond
  // Free practice before any lesson: there is nothing of the learner's own yet, so offer the course.
  const open = now.free && !ready && all.length > 0
  const caughtUp = !ready && !ahead && !open
  const next = ready || !all.length ? null : nextReviewAt(all)
  const anyway = !caughtUp || !all.length ? 0 : Math.min(anywayPool(all).length, sessionSize())
  const goal = settings.goal || 20
  const done = reviewsToday()
  const quiet = "inline-flex min-h-11 items-center justify-center rounded-sm text-sm underline underline-offset-4"

  return (
    <Card id="practice-due" className="gap-4 px-4 py-5 sm:px-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4">
        <div className="space-y-1">
          <h2 className="text-sm font-medium text-muted-foreground">{t("Review")}</h2>
          <p className="review-title text-2xl font-semibold text-balance sm:text-3xl">
            {!all.length ? t("No cards selected") : ready || open ? reviewTitle(now, lang, t) : ahead ? count(lang, ahead, "Learn 1 new card", "Learn {n} new cards") : t("You are all caught up")}
          </p>
          <p className="review-facts text-sm text-muted-foreground">
            {!all.length
              ? t("Turn some card types back on in the settings.")
              : open
                ? count(lang, all.length, "Every card, shuffled: {n} card", "Every card, shuffled: {n} cards")
                : ready
                  ? reviewFacts(now, lang, t)
                : ahead
                  ? t("Nothing from your lessons is waiting. These come from lessons ahead.")
                  : next && tx("The next review is due {when}.", { when: fromNow(next, lang) })}
          </p>
        </div>
        <div className="flex flex-col items-center gap-1">
          <ProgressRing value={done / goal} label={done + "/" + goal} size={72} />
          <span className="text-xs text-muted-foreground">{t("Today’s goal")}</span>
        </div>
      </div>
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <Button asChild className={primary}>
          {!all.length ? (
            <Link to="/settings">{t("Open settings")}</Link>
          ) : ready ? (
            <Link to="/practice/all?mine">{t(reviewAction(now))}</Link>
          ) : ahead || open ? (
            <Link to="/practice/all">{t(open ? reviewAction(now) : "Start learning")}</Link>
          ) : (
            <Link to="/practice/all?anyway">{count(lang, anyway, "Practice {n} card anyway", "Practice {n} cards anyway")}</Link>
          )}
        </Button>
        <Link to="/settings" className={quiet + " text-muted-foreground hover:text-foreground"}>
          {t("Practice settings")}
        </Link>
      </div>
      {all.length > 0 && (
        <div className="review-more flex flex-wrap items-center justify-center gap-x-6 border-t pt-2 empty:hidden sm:justify-start">
          {ready > 0 && now.beyond > 0 && (
            <Link to="/practice/all" className={quiet + " font-medium"}>
              {count(lang, now.beyond, "Add 1 new card from outside your lessons", "Add {n} new cards from outside your lessons")}
            </Link>
          )}
          {/* every card, whatever is due */}
          {!open && (caughtUp || ahead || now.free) && (
            <Link to="/practice/all?all" className={quiet + " font-medium"}>
              {count(lang, all.length, "Practice {n} card", "Practice all {n} cards")}
            </Link>
          )}
        </div>
      )}
    </Card>
  )
}

function Skills() {
  const { lang, t } = useI18n()
  useStore()
  const [scope, setScope] = useState<Scope>(() => picked ?? (lessonsDone() ? "mine" : "all"))
  const item = "h-9 flex-auto border border-input px-4 not-first:border-s-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
  return (
    <section aria-labelledby="skills" className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="skills" className="text-xl font-semibold">
            {t("Train one skill")}
          </h2>
          <p className="text-sm text-muted-foreground">{t("The switch applies to Recite, Tell rules apart and Know the rules.")}</p>
        </div>
        <ToggleGroup
          type="single"
          className="scope w-full sm:w-fit"
          value={scope}
          aria-label={t("Which cards")}
          onValueChange={(value) => {
            if (!value) return
            picked = value as Scope
            setScope(picked)
          }}
        >
          <ToggleGroupItem value="mine" data-scope="mine" className={item}>
            {t("My lessons")}
          </ToggleGroupItem>
          <ToggleGroupItem value="all" data-scope="all" className={item}>
            {t("Whole course")}
            <span className="course-total ms-1.5 text-xs font-normal tabular-nums">{count(lang, getCourse().deckById.all.cards.length, "{n} card", "{n} cards")}</span>
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <ul className="skills grid gap-2 sm:grid-cols-2 lg:grid-cols-5 lg:gap-3">
        {(Object.keys(DRILL_NAMES) as CardType[]).map((type) => {
          const n = drillIds(type, scope).length
          return (
            <li key={type} className="min-w-0 sm:last:col-span-2 lg:last:col-span-1">
              <Link to={"/practice/drill/" + type + (isScoped(type) ? "?scope=" + scope : "")} className="skill flex h-full items-center gap-3 rounded-xl border p-4 hover:bg-accent lg:flex-col lg:items-start">
                <span className="flex-1">
                  <span className="block font-semibold">{t(DRILL_NAMES[type])}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{t(ABOUT[type])}</span>
                </span>
                <span className="shrink-0 text-end text-xs tabular-nums max-lg:max-w-24 lg:text-start">{n ? count(lang, n, "{n} card", "{n} cards") : t("None from your lessons yet")}</span>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground rtl:rotate-180 lg:hidden" />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function ByLevel() {
  const { lang, t } = useI18n()
  useStore()
  const { D } = getCourse(lang)
  const [level, setLevel] = useState(() => String(currentLevel()))
  const deck = getCourse().deckById["level-" + level]
  const total = allowedIds(deck).length
  const ready = buildQueue(deck).length
  return (
    <section aria-labelledby="by-level" className="space-y-3">
      <h2 id="by-level" className="text-xl font-semibold">
        {t("Practice by level")}
      </h2>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select value={level} onValueChange={setLevel}>
          <SelectTrigger id="level-select" aria-label={t("Level")} className="h-11 w-full sm:w-96 lg:data-[size=default]:h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {D.levels.map((l) => (
              <SelectItem key={l.level} value={String(l.level)} className="min-h-11 lg:min-h-9">
                {t("Level " + l.level)} · {l.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button asChild variant="outline" className="h-11 lg:h-10">
          <Link to={"/practice/level-" + level}>{t("Practice this level")}</Link>
        </Button>
      </div>
      <p className="text-sm text-muted-foreground tabular-nums">
        {count(lang, total, "{n} card", "{n} cards")}
        {ready > 0 && <> · {count(lang, ready, "{n} card ready", "{n} cards ready")}</>}
      </p>
    </section>
  )
}

export function PracticePage() {
  return (
    <div className="space-y-8">
      <ReviewCard />
      <Skills />
      <ByLevel />
    </div>
  )
}
