/* New Arabic strings of the session: { "English string": "العربية" }. */

/** The Arabic forms of a counted phrase, keyed by its English plural (see lib/plural.ts). */
export function forms(key: string, [zero, one, two, few, many]: [string, string, string, string, string]): Record<string, string> {
  const all = { zero, one, two, few, many, other: many }
  return Object.fromEntries(Object.entries(all).map(([category, value]) => [key + "|" + category, value]))
}

export const session: Record<string, string> = {
  "Choose the rule": "اختر الحكم",
  Correct: "صحيح",
  Wrong: "خطأ",
  // Instead of the "try again" of js/i18n.js: a card cannot be answered twice.
  "Not quite. This is": "ليست الإجابة الصحيحة. الحكم هو",
  // Short enough for a grade button on the narrowest phones.
  "<10m": "دون 10 د",
  "Question. {done} of {total} done.": "السؤال. أنجزت {done} من {total}.",
  "Answer. {done} of {total} done.": "الإجابة. أنجزت {done} من {total}.",
  ...forms("You reviewed {n} cards. Nice recitation!", [
    "لم تراجع أي بطاقة.",
    "راجعت بطاقة واحدة. بارك الله في تلاوتك!",
    "راجعت بطاقتين. بارك الله في تلاوتك!",
    "راجعت {n} بطاقات. بارك الله في تلاوتك!",
    "راجعت {n} بطاقة. بارك الله في تلاوتك!",
  ]),
  ...forms("{n} misses came back for another try.", [
    "لم تعد أي إجابة.",
    "عادت إجابة واحدة لمحاولة أخرى.",
    "عادت إجابتان لمحاولة أخرى.",
    "عادت {n} إجابات لمحاولة أخرى.",
    "عادت {n} إجابة لمحاولة أخرى.",
  ]),
  ...forms("Continue with {n} more", ["تابع", "تابع مع بطاقة أخرى", "تابع مع بطاقتين أخريين", "تابع مع {n} بطاقات أخرى", "تابع مع {n} بطاقة أخرى"]),
}
