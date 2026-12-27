/* Counted phrases. English has two forms. Arabic has its own (zero, one, two, 3–10, 11–99, the
 * rest), looked up as "<English plural>|<CLDR category>" in the messages files. Where a category has
 * no entry of its own, "one" takes the translation of the English singular, and the others that of
 * the plural. */
import type { Lang } from "@/engine/data"
import { translate, translateWith } from "./i18n"

const arabic = new Intl.PluralRules("ar")

/** count(lang, n, "{n} card", "{n} cards"). The singular may leave out "{n}". */
export function count(lang: Lang, n: number, one: string, other: string): string {
  let key = n === 1 ? one : other
  if (lang === "ar") {
    const category = arabic.select(n)
    const own = other + "|" + category
    key = translate(own) !== own ? own : category === "one" ? one : other
  }
  return translateWith(key, { n })
}
