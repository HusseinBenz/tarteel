/* The lesson filter. It searches both editions, so "ikhfa" and "إخفاء" find the same lesson in
 * either language. */
import { getCourse } from "@/engine/data"

/** Lower case, without Arabic diacritics and tatweel, and with every alif form as a bare alif. */
export function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627")
}

let index: Record<string, string> | null = null

function textOf(id: string): string {
  index ??= {}
  return (index[id] ??= normalize(
    (["en", "ar"] as const)
      .map((lang) => {
        const l = getCourse(lang).D.lessons[id]
        return l ? [l.title, l.arabic, l.meaning].join(" ") : ""
      })
      .join(" "),
  ))
}

/** query: already normalized and trimmed. */
export function matches(id: string, query: string): boolean {
  return !query || textOf(id).includes(query)
}
