/* The first visit: what this is, a verse to try, one button to begin. */
import { RuleChips, Verse } from "@/components/tajweed"
import { Button } from "@/components/ui/button"
import { useHideTitle } from "@/components/layout"
import { getCourse } from "@/engine/data"
import { useI18n } from "@/lib/i18n"
import { Link } from "@/lib/router"
import { ArrowRight } from "lucide-react"

const LOOP = [
  ["Meet the rule", "What it means and which letters bring it in."],
  ["Hear it", "Real verses from the reciter, word by word."],
  ["Recite, then review", "Say it from memory. Cards return before you forget."],
] as const

export function NewVisitor() {
  const { lang, t } = useI18n()
  useHideTitle()
  const { D, lessonOrder } = getCourse(lang)
  const demo = D.frags["001001_001-004"] ?? Object.values(D.frags)[0]
  return (
    <div className="today-welcome space-y-10 lg:space-y-14 lg:pt-4">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_auto] lg:gap-x-12 lg:gap-y-8">
        <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
          <h1 className="text-3xl font-semibold text-balance">{t("Learn tajweed, one rule at a time")}</h1>
          <p className="mt-3 max-w-md text-base text-muted-foreground">{t("Read the Madinah Mushaf in color, hear each rule recited, then recite it yourself.")}</p>
        </div>
        <div className="flex flex-col items-stretch gap-2 sm:items-start lg:col-start-1 lg:row-start-2 lg:self-start">
          <Button asChild size="lg" className="h-12 text-base sm:min-w-60 lg:h-12">
            <Link to={"/lesson/" + lessonOrder[0]}>
              {t("Start the first lesson")}
              <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
          <Link to="/learn" className="inline-flex min-h-11 items-center justify-center rounded-sm text-sm font-medium underline underline-offset-4">
            {t("I already know some tajweed")}
          </Link>
        </div>
        <section aria-label={t("Try it now")} className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <p className="mb-2 text-sm text-muted-foreground">{t("Press Listen: each word lights up as it is recited.")}</p>
          <Verse frag={demo} play />
          <RuleChips ids={demo.classes} className="mx-auto mt-3 hidden max-w-88 justify-center sm:flex" />
        </section>
      </div>
      <section aria-labelledby="loop-title">
        <h2 id="loop-title" className="sr-only">
          {t("How Tarteel teaches")}
        </h2>
        <ol className="grid gap-4 border-t pt-6 sm:grid-cols-3 sm:gap-6">
          {LOOP.map(([title, text], i) => (
            <li key={title} className="flex gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold tabular-nums" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <h3 className="text-base font-semibold">{t(title)}</h3>
                <p className="text-sm text-muted-foreground">{t(text)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
