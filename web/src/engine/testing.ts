/* Test doubles: a tiny course and an in-memory localStorage. Not imported by the app. */
import { vi } from "vitest"
import type { Card, Course } from "./data"
import { loadState, STORAGE_KEY } from "./store"

/** n recite cards "a0".."a(n-1)" of one lesson, and one identify card "i0". */
export function fixture(n = 30): Course {
  const cards: Card[] = Array.from({ length: n }, (_, i) => ({ id: "a" + i, t: "r" as const, f: "f", lesson: "one", level: 0 }))
  cards.push({ id: "i0", t: "i", f: "f", prompt: "?", m: "", opts: ["one", "two"], lesson: "two", level: 0 })
  return {
    meta: { title: "t", counts: {} },
    legend: [],
    levels: [{ level: 0, slug: "l", title: "L", tagline: "", intro: "", lessons: ["one", "two"] }],
    lessons: { one: { id: "one", level: 0 }, two: { id: "two", level: 0 } } as unknown as Course["lessons"],
    frags: {},
    cards,
    symbols: [],
    decks: [{ id: "all", title: "All", kind: "all", cards: cards.map((c) => c.id) }],
  }
}

export function setup(stored?: unknown, course: Course = fixture()) {
  const memory = new Map<string, string>()
  if (stored !== undefined) memory.set(STORAGE_KEY, typeof stored === "string" ? stored : JSON.stringify(stored))
  vi.stubGlobal("window", { TARTEEL: course })
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => void memory.set(k, v),
  })
  loadState()
  return { memory, stored: () => JSON.parse(memory.get(STORAGE_KEY) as string) }
}
