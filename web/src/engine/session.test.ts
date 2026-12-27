import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { canGrade, gradeState, startState } from "./session"
import { setup } from "./testing"

beforeEach(() => void setup())
afterEach(() => vi.unstubAllGlobals())

describe("the session queue", () => {
  it("brings an 'Again' card back after three others, without counting it", () => {
    let s = startState(["a0", "a1", "a2", "a3", "a4", "a5"])
    s = gradeState(s, 0)
    expect(s).toMatchObject({ cur: "a1", done: 0, again: 1, total: 6, missed: ["a0"] })
    expect(s.queue).toEqual(["a2", "a3", "a0", "a4", "a5"])
    for (let i = 0; i < 3; i++) s = gradeState(s, 2)
    expect(s).toMatchObject({ cur: "a0", done: 3 })
    s = gradeState(s, 0)
    expect(s).toMatchObject({ again: 2, missed: ["a0"] })
  })

  it("puts it at the end of a short queue, and at once when it is alone", () => {
    let s = gradeState(startState(["a0", "a1"]), 0)
    expect([s.cur, ...s.queue]).toEqual(["a1", "a0"])
    s = gradeState(startState(["a0"]), 0)
    expect(s).toMatchObject({ cur: "a0", done: 0 })
    s = gradeState(s, 1)
    expect(s).toMatchObject({ cur: null, done: 1, total: 1 })
  })

  it("grades only after the answer is shown", () => {
    const s = startState(["i0"])
    expect(s.order?.slice().sort()).toEqual(["one", "two"])
    expect(canGrade(s)).toBe(false)
    expect(canGrade({ ...s, answered: "one" })).toBe(true)
    expect(canGrade({ ...s, revealed: true })).toBe(true)
    expect(canGrade(startState([]))).toBe(false)
  })
})
