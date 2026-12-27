/* Where the learner is in the course. */
import { getCourse, type CardType } from "./data"
import { learnedIn } from "./srs"
import { getState } from "./store"

export function lessonDone(id: string): boolean {
  return !!getState().lessons[id]?.done
}

/** The first unfinished lesson; null when the course is complete. */
export function nextLesson(): string | null {
  return getCourse().lessonOrder.find((id) => !lessonDone(id)) ?? null
}

export function lessonsDone(ids: readonly string[] = getCourse().lessonOrder): number {
  return ids.filter(lessonDone).length
}

/** The level of the next lesson; the last level when the course is complete. */
export function currentLevel(): number {
  const { D } = getCourse()
  const next = nextLesson()
  return next ? D.lessons[next].level : D.levels[D.levels.length - 1].level
}

/** Whether the learner has finished a lesson or learned a card before. */
export function isReturning(): boolean {
  return lessonsDone() > 0 || learnedIn(getCourse().deckById.all.cards) > 0
}

/** Cards for one skill drill. "mine": finished lessons plus cards already graded;
 *  it applies to r, i and c (signs and colors belong to no lesson). */
export function drillIds(type: CardType, scope: "mine" | "all"): string[] {
  const graded = getState().cards
  const scoped = scope === "mine" && (type === "r" || type === "i" || type === "c")
  return getCourse()
    .D.cards.filter((c) => c.t === type && (!scoped || !!graded[c.id] || (!!c.lesson && lessonDone(c.lesson))))
    .map((c) => c.id)
}
