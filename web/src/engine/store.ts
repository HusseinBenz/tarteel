/* Progress, spaced repetition state and preferences: localStorage "tarteel.v1", all optional.
 * Same key and shape as before the redesign, so existing learners keep everything.
 * Updates replace the objects they change, so React sees them; nothing else differs. */
import { useSyncExternalStore } from "react"
import type { CardType, Step } from "./data"

export const STORAGE_KEY = "tarteel.v1"

export interface Settings {
  autoplay: boolean
  newPerDay: number
  goal: number
  sessionSize: number
  mode: "smart" | "free"
  types: Record<CardType, boolean>
  theme: "auto" | "light" | "dark"
  speed: number
}
export interface CardState {
  ef: number
  iv: number
  reps: number
  lapses: number
  due: number
}
export interface LessonState {
  seen?: Partial<Record<Step, boolean>>
  done?: boolean
  at?: number
}
export interface DayState {
  reviews: number
  fresh: number
  again?: number
}
export interface State {
  cards: Record<string, CardState>
  lessons: Record<string, LessonState>
  days: Record<string, DayState>
  settings: Settings
}

const obj = <T extends object>(v: unknown): T => (v && typeof v === "object" && !Array.isArray(v) ? v : {}) as T

function defaults(): Settings {
  return { autoplay: false, newPerDay: 12, goal: 20, sessionSize: 20, mode: "smart", types: { r: true, i: true, c: true, s: true, k: true }, theme: "auto", speed: 1 }
}

let S = { cards: {}, lessons: {}, days: {}, settings: defaults() } as State
let snapshot: State = { ...S }
const listeners = new Set<() => void>()

/** Engine only: apply a change and tell React. Call saveState() to keep it. */
export function mutate(change: (s: State) => void): void {
  change(S)
  snapshot = { ...S }
  listeners.forEach((fn) => fn())
}

/** Takes whatever was stored or imported. Anything that is not an object is ignored. */
export function adopt(parsed: unknown): void {
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) S = parsed as State
  mutate((s) => {
    s.cards = obj(s.cards)
    s.lessons = obj(s.lessons)
    s.days = obj(s.days)
    s.settings = Object.assign(defaults(), obj<Partial<Settings>>(s.settings))
    const types = s.settings.types
    if (!types || typeof types !== "object") s.settings.types = defaults().types
  })
}

/** Forget what is in memory and read storage again. */
export function loadState(): void {
  let parsed: unknown = null
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) parsed = JSON.parse(raw)
  } catch {
    /* private mode or corrupt value: run without it */
  }
  S = { cards: {}, lessons: {}, days: {}, settings: defaults() }
  adopt(parsed)
}

export function saveState(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(S))
  } catch {
    /* storage blocked or full */
  }
}

export function getState(): State {
  return snapshot
}
export function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
/** The stored state; the component re-renders whenever it changes. */
export function useStore(): State {
  return useSyncExternalStore(subscribe, getState, getState)
}

export function updateSettings(patch: Partial<Settings>): void {
  mutate((s) => {
    s.settings = { ...s.settings, ...patch }
  })
  saveState()
}

export function markSeen(id: string, step: Step): void {
  const rec = obj<LessonState>(S.lessons[id])
  if (rec.seen?.[step]) return
  mutate((s) => {
    s.lessons = { ...s.lessons, [id]: { ...rec, seen: { ...obj<object>(rec.seen), [step]: true } } }
  })
  saveState()
}

export function markDone(id: string): void {
  mutate((s) => {
    s.lessons = { ...s.lessons, [id]: { ...obj<LessonState>(s.lessons[id]), done: true, at: Date.now() } }
  })
  saveState()
}

/** The text of a backup file. */
export function exportBackup(): string {
  return JSON.stringify({ app: "tarteel", version: 1, exported: new Date().toISOString(), state: S }, null, 1)
}

/** Replace the state with a backup file's. False (and nothing changes) if it is not a Tarteel backup. */
export function importBackup(json: string): boolean {
  let data: { app?: unknown; state?: { cards?: unknown } } | null = null
  try {
    data = JSON.parse(json)
  } catch {
    /* not JSON */
  }
  if (!data || data.app !== "tarteel" || !data.state || typeof data.state.cards !== "object") return false
  adopt(data.state)
  saveState()
  return true
}
