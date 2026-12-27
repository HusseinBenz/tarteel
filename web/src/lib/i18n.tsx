/* The interface language. js/i18n.js holds the dictionary; src/messages adds the new strings.
 * Keys are the English strings. Switching happens in place: no reload, no history entry. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { flushSync } from "react-dom"
import type { Lang } from "@/engine/data"
import { getAudio } from "./audio"

export type { Lang }
type Vars = Record<string, string | number>

export function translate(value: string): string {
  return window.TarteelI18n?.text(value) ?? value
}
/** Translate a template, then fill in its values: tx("Continue with {n} more", { n: 4 }). */
export function translateWith(template: string, vars: Vars): string {
  return Object.keys(vars).reduce((s, k) => s.split("{" + k + "}").join(String(vars[k])), translate(template))
}

export interface I18n {
  lang: Lang
  dir: "ltr" | "rtl"
  t: (value: string) => string
  tx: (template: string, vars: Vars) => string
  setLang: (lang: Lang) => void
  /** False when the Arabic data or dictionary did not load. */
  canSwitch: boolean
}

function apply(lang: Lang) {
  window.TarteelI18n?.use(lang)
  document.documentElement.lang = lang
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"
}

const Context = createContext<I18n | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setState] = useState<Lang>(() => {
    // The inline script in index.html has already resolved the language from the URL or storage.
    const initial: Lang = document.documentElement.lang === "ar" && window.TARTEEL_AR ? "ar" : "en"
    apply(initial)
    return initial
  })

  const setLang = useCallback((next: Lang) => {
    const url = new URL(location.href)
    url.searchParams.set("lang", next)
    try {
      localStorage.setItem("tarteel.language", next)
    } catch {
      /* optional storage */
    }
    // Browsers may refuse to rewrite a file:// URL: fall back to loading it.
    try {
      history.replaceState(history.state, "", url.href)
    } catch {
      location.href = url.href
      return
    }
    getAudio().stop()
    const y = window.scrollY
    apply(next)
    flushSync(() => setState(next))
    window.scrollTo(0, y)
  }, [])

  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!meta) return
    meta.dataset.en ??= meta.content
    meta.content = lang === "ar" ? "تعلم التجويد خطوة بخطوة مع مصحف المدينة والأمثلة المسموعة والبطاقات التعليمية." : meta.dataset.en
  }, [lang])

  const value = useMemo<I18n>(
    () => ({
      lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      // New functions for each language, so memoised text is recomputed.
      t: (s) => translate(s),
      tx: (s, vars) => translateWith(s, vars),
      setLang,
      canSwitch: !!(window.TARTEEL_AR && window.TarteelI18n),
    }),
    [lang, setLang],
  )
  return <Context.Provider value={value}>{children}</Context.Provider>
}

export function useI18n(): I18n {
  const value = useContext(Context)
  if (!value) throw new Error("useI18n needs I18nProvider")
  return value
}
