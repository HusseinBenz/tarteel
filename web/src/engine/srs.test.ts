/* Expected values are worked out from the previous site/js/app.js. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { allowedIds, buildQueue, DAY, dayKey, fmtInterval, freshLeft, grade, nextInterval, recall, streak, type Grade } from "./srs"
import { getState, updateSettings } from "./store"
import { setup } from "./testing"

const NOW = new Date(2026, 4, 15, 12, 0, 0).getTime()
const card = (reps: number, iv: number, ef?: number) => ({ reps, iv, ef: ef as number, lapses: 0, due: 0 })
const deck = () => ({ cards: Array.from({ length: 30 }, (_, i) => "a" + i) })

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("nextInterval", () => {
  it.each([
    ["a new card", undefined, [0, 1, 1, 3]],
    ["a lapsed card", card(0, 0, 2.5), [0, 1, 1, 3]],
    ["one day in", card(1, 1, 2.5), [0, 2, 3, 3]],
    ["ten days in", card(3, 10, 2.5), [0, 12, 25, 33]],
    ["without an ease", card(2, 4), [0, 5, 10, 13]],
    ["at the lowest ease", card(2, 2, 1.3), [0, 3, 3, 3]],
  ])("%s", (_, c, expected) => {
    expect(([0, 1, 2, 3] as Grade[]).map((g) => nextInterval(c, g))).toEqual(expected)
  })

  it("is written as before", () => {
    expect([0, 1, 6, 7, 29, 30, 45].map(fmtInterval)).toEqual(["<10m", "1d", "6d", "1w", "4w", "1mo", "2mo"])
  })
})

describe("grade", () => {
  it("creates a card and counts the day", () => {
    const { stored } = setup()
    grade("a0", 2)
    expect(stored().cards.a0).toEqual({ ef: 2.5, iv: 1, reps: 1, lapses: 0, due: NOW + DAY })
    expect(stored().days[dayKey()]).toEqual({ reviews: 1, fresh: 1 })
  })

  it("sends a missed card back in ten minutes", () => {
    const { stored } = setup({ cards: { a0: card(3, 10, 2.5) } })
    grade("a0", 0)
    expect(stored().cards.a0).toEqual({ ef: 2.5, iv: 0, reps: 0, lapses: 1, due: NOW + 600000 })
    expect(stored().days[dayKey()]).toEqual({ reviews: 1, fresh: 0, again: 1 })
  })

  it.each([
    [0, 24], // 25 * 0.95 = 23.75
    [0.5, 25],
    [1, 26], // 25 * 1.05 = 26.25
  ])("nudges long intervals (random %s)", (random, iv) => {
    vi.spyOn(Math, "random").mockReturnValue(random)
    const { stored } = setup({ cards: { a0: card(3, 10, 2.5) } })
    grade("a0", 2)
    expect(stored().cards.a0).toMatchObject({ iv, reps: 4, ef: 2.5, due: NOW + iv * DAY })
  })

  it("moves the ease, never below 1.3", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5)
    const { stored } = setup({ cards: { a0: card(3, 10, 1.35), a1: card(3, 10, 2.5) } })
    grade("a0", 1)
    grade("a1", 3)
    expect(stored().cards.a0.ef).toBe(1.3)
    expect(stored().cards.a1.ef).toBeCloseTo(2.65)
  })
})

describe("buildQueue", () => {
  const stored = () => ({
    cards: { a0: { ...card(1, 1), due: NOW - 10 }, a1: { ...card(1, 1), due: NOW - 500 }, a2: { ...card(1, 1), due: NOW + DAY } },
  })

  it("serves due cards, oldest first, then new cards up to the daily cap", () => {
    setup(stored())
    updateSettings({ newPerDay: 3 })
    expect(buildQueue(deck())).toEqual(["a1", "a0", "a3", "a4", "a5"])
  })

  it("counts the new cards already seen today", () => {
    setup({ ...stored(), days: { [dayKey(new Date(NOW))]: { reviews: 2, fresh: 11 } } })
    expect(freshLeft()).toBe(1)
    expect(buildQueue(deck())).toEqual(["a1", "a0", "a3"])
  })

  it("keeps a sitting to the session size", () => {
    setup(stored())
    updateSettings({ sessionSize: 4 })
    expect(buildQueue(deck())).toEqual(["a1", "a0", "a3", "a4"])
    expect(buildQueue(deck(), { all: true })).toHaveLength(30)
  })

  it("shuffles everything in free practice", () => {
    setup(stored())
    updateSettings({ mode: "free" })
    expect(buildQueue(deck()).slice().sort()).toEqual(deck().cards.slice().sort())
  })

  it("leaves out card types that are off, unless asked to keep them", () => {
    setup()
    updateSettings({ types: { r: false, i: true, c: true, s: true, k: true } })
    const both = { cards: ["a0", "i0"] }
    expect(allowedIds(both)).toEqual(["i0"])
    expect(buildQueue(both, { ignoreTypes: true })).toEqual(["a0", "i0"])
  })
})

describe("streak and recall", () => {
  const day = (back: number) => dayKey(new Date(NOW - back * DAY))
  const days = (entries: [number, number, number?][]) => ({ days: Object.fromEntries(entries.map(([back, reviews, again]) => [day(back), { reviews, fresh: 0, again }])) })

  it.each([
    ["nothing", [], 0],
    ["today", [[0, 3]], 1],
    ["up to yesterday", [[1, 3], [2, 1]], 2],
    ["through today", [[0, 1], [1, 1], [2, 1]], 3],
    ["broken by a gap", [[0, 1], [2, 1], [3, 1]], 1],
    ["ended two days ago", [[2, 5]], 0],
  ] as [string, [number, number][], number][])("%s", (_, entries, n) => {
    setup(days(entries))
    expect(streak()).toBe(n)
  })

  it("needs five reviews before showing recall", () => {
    setup(days([[0, 4]]))
    expect(recall()).toBe("—")
    setup(days([[0, 4], [3, 4, 2]]))
    expect(recall()).toBe("75%")
    expect(getState().days[day(3)].again).toBe(2)
  })
})
