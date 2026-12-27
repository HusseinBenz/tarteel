/* The course as built by tools/build_site.py: window.TARTEEL and window.TARTEEL_AR.
 * Both editions share ids; only the words differ. */

export type Lang = "en" | "ar"
export type CardType = "r" | "i" | "c" | "s" | "k"
export type Step = "learn" | "see" | "try"

export interface Frag {
  id: string
  ref: string
  surah: number
  ayah: number
  ayah_end?: number
  surah_name: string
  surah_arabic: string
  page: number
  whole_verse: boolean
  html: string
  plain: string
  classes: string[]
  gloss: string
  audio: string
  label: string
  label_long: string
  timing?: { dur: number; words: [number, number][] } | null
}

export interface Level {
  level: number
  slug: string
  title: string
  tagline: string
  intro: string
  lessons: string[]
}

export interface Example {
  f: string
  note?: string
  /** Card ids built from this example. */
  r?: string
  i?: string
}

export interface Lesson {
  id: string
  level: number
  /** Position inside its level, from 1. */
  n: number
  title: string
  arabic: string
  meaning: string
  summary: string
  explain: string[]
  letters: string | null
  letters_label: string | null
  counts: string | null
  /** Legend ids (tajweed classes) that mark this rule. */
  colors: string[]
  how: string[]
  spot: string | null
  tips: string[]
  mistakes: string[]
  examples: Example[]
  showcase: Example[]
  practice_link: string | null
  identify: unknown
  cards: string[]
}

interface CardBase {
  id: string
  lesson: string | null
  level: number | null
}
/** r recite, i identify the rule, c concept, s sign, k color. */
export type Card =
  | (CardBase & { t: "r"; f: string })
  | (CardBase & { t: "i"; f: string; prompt: string; m: string; opts: string[] })
  | (CardBase & { t: "c"; q: string; a: string })
  | (CardBase & { t: "s"; sym: string; group: string })
  | (CardBase & { t: "k"; cls: string })

export interface Deck {
  id: string
  title: string
  kind: string
  level?: number
  lesson?: string
  cards: string[]
}

export interface Sign {
  id: string
  glyph: string
  name: string
  arabic: string
  meaning: string
  action: string
  f?: string | null
  note?: string | null
}

export interface SignGroup {
  id: string
  title: string
  blurb: string
  items: Sign[]
}

export interface Legend {
  id: string
  name: string
  arabic: string
  short: string
  sample: string
  lesson: string
}

export interface Course {
  meta: { title: string; counts: Record<string, number> }
  legend: Legend[]
  levels: Level[]
  lessons: Record<string, Lesson>
  frags: Record<string, Frag>
  cards: Card[]
  symbols: SignGroup[]
  decks: Deck[]
}

export interface CourseData {
  D: Course
  legend: Record<string, Legend>
  cardById: Record<string, Card>
  deckById: Record<string, Deck>
  symById: Record<string, Sign>
  lessonOrder: string[]
}

const cache = new WeakMap<Course, CourseData>()

export function hasCourse(): boolean {
  return !!window.TARTEEL
}

/** The course in one language. Falls back to English when the Arabic data is missing. */
export function getCourse(lang: Lang = "en"): CourseData {
  const D = (lang === "ar" && window.TARTEEL_AR) || window.TARTEEL
  if (!D) throw new Error("Could not load the course data.")
  let data = cache.get(D)
  if (!data) {
    data = { D, legend: {}, cardById: {}, deckById: {}, symById: {}, lessonOrder: [] }
    for (const c of D.legend) data.legend[c.id] = c
    for (const c of D.cards) data.cardById[c.id] = c
    for (const d of D.decks) data.deckById[d.id] = d
    for (const g of D.symbols) for (const i of g.items) data.symById[i.id] = i
    for (const l of D.levels) data.lessonOrder.push(...l.lessons)
    cache.set(D, data)
  }
  return data
}
