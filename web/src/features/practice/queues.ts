/* What the review, the skill drills and "Practice anyway" serve, and when the next review is due.
 * The review queue itself is the engine's buildQueue. */
import { useRef, useState } from "react"
import { getCourse, type CardType, type Lang } from "@/engine/data"
import { drillIds, lessonDone, nextLesson } from "@/engine/progress"
import { allowedIds, buildQueue, countStates, freshLeft, shuffle, state } from "@/engine/srs"
import { getState } from "@/engine/store"
import { count } from "@/lib/plural"

export type Scope = "mine" | "all"

/** What may be suggested as the review: cards already met, and those of finished lessons; after
 *  the course, everything. Never the new cards of lessons still ahead. */
export function studyPool(ids: readonly string[]): string[] {
  if (!nextLesson()) return ids.slice()
  const { D, lessonOrder } = getCourse()
  const taken = new Set(lessonOrder.filter(lessonDone).flatMap((id) => D.lessons[id].cards))
  const { cards } = getState()
  return ids.filter((id) => cards[id] || taken.has(id))
}

export interface Review {
  /** How many cards #/practice/all?mine serves right now. */
  size: number
  /** All the due cards, also those beyond one sitting. */
  due: number
  /** New cards today still has room for, from the pool. */
  fresh: number
  free: boolean
  /** New cards #/practice/all would add from outside the pool. */
  beyond: number
}

export function review(): Review {
  const deck = getCourse().deckById.all
  const pool = studyPool(deck.cards)
  const inPool = new Set(pool)
  const states = countStates(allowedIds({ cards: pool }))
  const free = getState().settings.mode === "free"
  return {
    size: buildQueue({ cards: pool }).length,
    due: states.due,
    fresh: free ? 0 : Math.min(states.new, freshLeft()),
    free,
    beyond: free ? 0 : buildQueue(deck).filter((id) => !inPool.has(id)).length,
  }
}

/** "Review 12 cards", the same words on Today and on Practice. */
export function reviewTitle(r: Review, lang: Lang, t: (s: string) => string): string {
  if (r.free) return t("Free practice")
  return r.due ? count(lang, r.size, "Review {n} card", "Review {n} cards") : count(lang, r.size, "Learn 1 new card", "Learn {n} new cards")
}

/** The line under it: "18 due · 5 new today · 20 cards at a time". */
export function reviewFacts(r: Review, lang: Lang, t: (s: string) => string): string {
  return [
    r.due > 0 && count(lang, r.due, "{n} due", "{n} due"),
    r.free && t("Cards from your lessons, shuffled"),
    r.fresh > 0 && count(lang, r.fresh, "{n} new today", "{n} new today"),
    // more is waiting than one sitting serves
    !r.free && r.due + r.fresh > r.size && count(lang, r.size, "{n} card at a time", "{n} cards at a time"),
  ]
    .filter(Boolean)
    .join(" · ")
}

/** The button under it, with the verb of the title. */
export const reviewAction = (r: Review) => (r.free ? "Start free practice" : r.due ? "Start review" : "Start learning")

/** The drills the "My lessons / Whole course" switch applies to. */
export const isScoped = (type: CardType) => type === "r" || type === "i" || type === "c"

export const sessionSize = () => getState().settings.sessionSize || 20

/** Every card of a drill, those due first. The daily limit on new cards is for reviews, not drills. */
export function drillQueue(type: CardType, scope: Scope): string[] {
  const ids = drillIds(type, scope)
  const { cards } = getState()
  const due = ids.filter((id) => state(id) === "due").sort((a, b) => cards[a].due - cards[b].due)
  return [...due, ...shuffle(ids.filter((id) => state(id) !== "due"))]
}

/** "Practice anyway": what the learner has met, soonest due first; before that, anything. */
export function anywayPool(ids: readonly string[]): string[] {
  const { cards } = getState()
  const met = ids.filter((id) => cards[id]).sort((a, b) => cards[a].due - cards[b].due)
  return met.length ? met : shuffle(ids)
}

/** A long list in sittings of settings.sessionSize: the props SessionView needs. Read on mount. */
export function useBatches(make: () => string[]) {
  const [all] = useState(make)
  const [ids] = useState(() => all.slice(0, sessionSize()))
  const served = useRef(ids.length)
  return {
    ids,
    more: () => all.slice(served.current, served.current + sessionSize()),
    onMore: () => {
      served.current += sessionSize()
    },
  }
}

/** When there will be something to review again; null if nothing is scheduled. */
export function nextReviewAt(ids: readonly string[]): number | null {
  const { cards, settings } = getState()
  const now = Date.now()
  const times = ids.map((id) => cards[id]?.due).filter((due): due is number => !!due && due > now)
  // New cards held back by today's limit come back tomorrow.
  if (countStates(ids).new && !freshLeft() && settings.newPerDay) times.push(new Date().setHours(24, 0, 0, 0))
  return times.length ? Math.min(...times) : null
}

/** "in 10 minutes", "tomorrow", "in 3 days". */
export function fromNow(at: number, lang: Lang): string {
  const format = new Intl.RelativeTimeFormat(lang === "ar" ? "ar-u-nu-latn" : "en", { numeric: "auto" })
  const minutes = Math.max(1, Math.ceil((at - Date.now()) / 60000))
  if (minutes < 60) return format.format(minutes, "minute")
  const midnight = (time: number) => new Date(time).setHours(0, 0, 0, 0)
  const days = Math.round((midnight(at) - midnight(Date.now())) / 86400000)
  if (!days) return format.format(Math.round(minutes / 60), "hour")
  return days < 60 ? format.format(days, "day") : format.format(Math.round(days / 30), "month")
}
