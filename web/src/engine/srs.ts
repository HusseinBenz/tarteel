/* Spaced repetition (simplified SM-2) and the figures derived from it. */
import { getCourse } from "./data"
import { getState, mutate, saveState, type CardState, type DayState } from "./store"

export const DAY = 86400000
/** 0 again, 1 hard, 2 good, 3 easy. */
export type Grade = 0 | 1 | 2 | 3

export function shuffle<T>(list: readonly T[]): T[] {
  const a = list.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const t = a[i]
    a[i] = a[j]
    a[j] = t
  }
  return a
}

/** The key of one day in the stored history: local date, YYYY-MM-DD. */
export function dayKey(d: Date = new Date()): string {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")
}

export function state(id: string): "new" | "due" | "later" {
  const c = getState().cards[id]
  return !c ? "new" : c.due <= Date.now() ? "due" : "later"
}

/** Days until the card returns if graded g now. */
export function nextInterval(c: CardState | null | undefined, g: Grade): number {
  if (g === 0) return 0
  if (!c || !c.reps) return g === 3 ? 3 : 1
  const ef = c.ef || 2.5
  const iv = c.iv * (g === 1 ? 1.2 : g === 2 ? ef : ef * 1.3)
  return Math.max(c.iv + 1, Math.round(iv))
}

export function fmtInterval(days: number): string {
  return days === 0 ? "<10m" : days < 7 ? days + "d" : days < 30 ? Math.round(days / 7) + "w" : Math.round(days / 30) + "mo"
}

export function grade(id: string, g: Grade): void {
  const stored = getState().cards[id]
  const fresh = !stored
  const c: CardState = stored ? { ...stored } : ({ ef: 2.5, iv: 0, reps: 0, lapses: 0 } as CardState)
  let iv = nextInterval(stored, g)
  // Nudge longer intervals by a few percent, so cards learned together do not all fall due on one day.
  if (iv >= 4) iv = Math.max(c.iv + 1, Math.round(iv * (0.95 + Math.random() * 0.1)))
  if (g === 0) {
    c.lapses++
    c.reps = 0
    c.iv = 0
    c.due = Date.now() + 10 * 60000
  } else {
    c.reps++
    c.iv = iv
    c.ef = Math.max(1.3, c.ef + (g === 1 ? -0.15 : g === 3 ? 0.15 : 0))
    c.due = Date.now() + iv * DAY
  }
  mutate((s) => {
    s.cards = { ...s.cards, [id]: c }
    const key = dayKey()
    const day: DayState = { ...(s.days[key] || { reviews: 0, fresh: 0 }) }
    day.reviews++
    if (fresh) day.fresh++
    if (g === 0) day.again = (day.again || 0) + 1
    s.days = { ...s.days, [key]: day }
  })
  saveState()
}

export function countStates(ids: readonly string[]): { new: number; due: number; later: number } {
  const r = { new: 0, due: 0, later: 0 }
  for (const id of ids) r[state(id)]++
  return r
}

/** A deck's cards, without the card types turned off in the settings. */
export function allowedIds(deck: { cards: readonly string[] }): string[] {
  const types = getState().settings.types
  const { cardById } = getCourse()
  return deck.cards.filter((id) => types[cardById[id].t])
}

/** How many new cards today still has room for. */
export function freshLeft(): number {
  const s = getState()
  return Math.max(0, s.settings.newPerDay - (s.days[dayKey()]?.fresh || 0))
}

/** The cards of one sitting.
 *  all: every allowed card, in order. ignoreTypes: keep card types that are turned off (skill drills). */
export function buildQueue(deck: { cards: readonly string[] }, opts: { all?: boolean; ignoreTypes?: boolean } = {}): string[] {
  const ids = opts.ignoreTypes ? deck.cards.slice() : allowedIds(deck)
  if (opts.all) return ids
  const { settings, cards } = getState()
  if (settings.mode === "free") return shuffle(ids)
  const due = ids.filter((id) => state(id) === "due").sort((a, b) => cards[a].due - cards[b].due)
  const fresh = ids.filter((id) => state(id) === "new")
  // Short sittings: a long queue is served in parts the learner can finish.
  return due.concat(fresh.slice(0, freshLeft())).slice(0, settings.sessionSize || 20)
}

export function learnedIn(ids: readonly string[]): number {
  const cards = getState().cards
  return ids.filter((id) => cards[id] && cards[id].reps > 0).length
}

export function reviewsToday(): number {
  return getState().days[dayKey()]?.reviews || 0
}

/** The last n days, oldest first; today is last. */
export function lastDays(n: number): DayState[] {
  const days = getState().days
  const out: DayState[] = []
  const d = new Date()
  for (let i = 0; i < n; i++) {
    out.unshift(days[dayKey(d)] || { reviews: 0, fresh: 0 })
    d.setDate(d.getDate() - 1)
  }
  return out
}

export function streak(): number {
  const days = getState().days
  let n = 0
  const d = new Date()
  if (!days[dayKey(d)]?.reviews) d.setDate(d.getDate() - 1)
  while (days[dayKey(d)]?.reviews) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

/** The share of this week's reviews that were remembered: "87%", or "—" with too few reviews. */
export function recall(): string {
  let r = 0
  let a = 0
  for (const d of lastDays(7)) {
    r += d.reviews || 0
    a += d.again || 0
  }
  return r >= 5 ? Math.round((100 * (r - a)) / r) + "%" : "—"
}
