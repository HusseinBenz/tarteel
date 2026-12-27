import { afterEach, describe, expect, it, vi } from "vitest"
import { adopt, exportBackup, getState, importBackup, markDone, markSeen, saveState, updateSettings } from "./store"
import { setup } from "./testing"

afterEach(() => vi.unstubAllGlobals())

const DEFAULTS = { autoplay: false, newPerDay: 12, goal: 20, sessionSize: 20, mode: "smart", types: { r: true, i: true, c: true, s: true, k: true }, theme: "auto", speed: 1 }
const EMPTY = { cards: {}, lessons: {}, days: {}, settings: DEFAULTS }

describe("loading", () => {
  it.each([
    ["nothing", undefined],
    ["not JSON", "{oops"],
    ["null", "null"],
    ["a number", "5"],
    ["a string", '"x"'],
    ["an array", "[1,2]"],
    ["null and scalar parts", { cards: null, lessons: 5, days: [], settings: null }],
    ["null card types", { settings: { types: null } }],
  ])("starts clean from %s", (_, stored) => {
    setup(stored)
    expect(getState()).toEqual(EMPTY)
  })

  it("adopt() ignores what is not an object", () => {
    setup({ lessons: { one: { done: true } } })
    for (const junk of [null, 3, "x", [1]]) adopt(junk)
    expect(getState().lessons).toEqual({ one: { done: true } })
  })

  it("keeps stored values and unknown keys, and writes nothing by loading", () => {
    const old = { cards: { a0: { ef: 2.2, iv: 4, reps: 2, lapses: 0, due: 5 } }, settings: { goal: 40, theme: "dark" }, extra: 1 }
    const { memory, stored } = setup(old)
    expect(memory.get("tarteel.v1")).toBe(JSON.stringify(old))
    saveState()
    expect(stored()).toEqual({ cards: old.cards, lessons: {}, days: {}, settings: { ...DEFAULTS, goal: 40, theme: "dark" }, extra: 1 })
  })

  it("works without any storage", () => {
    setup()
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked")
      },
      setItem: () => {
        throw new Error("blocked")
      },
    })
    updateSettings({ goal: 10 })
    expect(getState().settings.goal).toBe(10)
  })
})

describe("actions", () => {
  it("records seen steps and finished lessons", () => {
    const { stored } = setup({ lessons: { one: { seen: { learn: true } } } })
    const before = getState()
    markSeen("one", "see")
    markDone("one")
    expect(stored().lessons.one).toMatchObject({ seen: { learn: true, see: true }, done: true })
    expect(stored().lessons.one.at).toBeTypeOf("number")
    expect(getState()).not.toBe(before)
    expect(before.lessons.one).toEqual({ seen: { learn: true } })
  })

  it("round-trips a backup and refuses other files", () => {
    setup()
    updateSettings({ goal: 40 })
    const file = exportBackup()
    expect(JSON.parse(file)).toMatchObject({ app: "tarteel", version: 1 })
    setup()
    for (const bad of ["x", "null", "{}", '{"app":"other","state":{"cards":{}}}', '{"app":"tarteel","state":{}}']) expect(importBackup(bad)).toBe(false)
    expect(getState().settings.goal).toBe(20)
    expect(importBackup(file)).toBe(true)
    expect(getState().settings.goal).toBe(40)
  })
})
