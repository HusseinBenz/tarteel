/* Matching for the reference filter and the search dialog, over both editions, so "ikhfa" and
 * "إخفاء" find the same thing whatever the interface language. */
import { getCourse } from "@/engine/data"

/** As before the redesign: no case, no vowel marks or tatweel, every hamza-carrying alif is alif. */
export function normalize(s: string | null | undefined): string {
  return String(s ?? "")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
}

export interface Entry {
  /** What the thing is called: ranks first. */
  names: (string | null | undefined)[]
  /** Its description: still found, ranked last. */
  other?: (string | null | undefined)[]
  /** A Quran mark: found by pasting it. */
  glyph?: string
}

/** 0: no match. Higher is closer. */
export function score(query: string, { names, other = [], glyph }: Entry): number {
  const raw = query.trim()
  if (!raw) return 0
  if (glyph && glyph.replace(/ـ/g, "").includes(raw.replace(/ـ/g, "") || raw)) return 5
  const q = normalize(raw).trim()
  if (!q) return 0
  let best = 0
  for (const name of names) {
    const n = normalize(name)
    const words = n.split(/[\s()/-]+/)
    const found =
      n === q || n === "ال" + q
        ? 5
        : n.startsWith(q) || n.startsWith("ال" + q)
          ? 4
          : words.some((w) => w.startsWith(q) || w.startsWith("ال" + q))
            ? 3
            : n.includes(q)
              ? 2
              : 0
    best = Math.max(best, found)
  }
  return best || (other.some((o) => normalize(o).includes(q)) ? 1 : 0)
}

const editions = () => [getCourse("en"), getCourse("ar")]
/** Ids are transliterations learners know ("sajdah", "saktah") where the English name is not. */
const spoken = (id: string) => id.replace(/-/g, " ")

export function lessonEntry(id: string): Entry {
  const both = editions().map((c) => c.D.lessons[id])
  return { names: [...both.flatMap((l) => [l.title, l.arabic]), spoken(id)], other: both.map((l) => l.meaning) }
}

export function signEntry(id: string): Entry {
  const both = editions().map((c) => c.symById[id])
  return { names: [...both.flatMap((s) => [s.name, s.arabic]), spoken(id)], other: both.flatMap((s) => [s.meaning, s.action]), glyph: both[0].glyph }
}

export function colorEntry(id: string): Entry {
  const both = editions().map((c) => c.legend[id])
  return { names: both.flatMap((r) => [r.name, r.arabic]), other: both.map((r) => r.short) }
}
