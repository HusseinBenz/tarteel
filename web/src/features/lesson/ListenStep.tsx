/* Hear the rule in the Quran: the core examples, then more of them on request. */
import { useRef, type SyntheticEvent } from "react"
import { ChevronDown } from "lucide-react"
import { PlayAllButton, RuleCard, Verse, hasFacts } from "@/components/tajweed"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { getCourse, type Example, type Lesson } from "@/engine/data"
import { getAudio } from "@/lib/audio"
import { useI18n } from "@/lib/i18n"
import { useIsDesktop } from "@/lib/media"
import { Link } from "@/lib/router"
import { cn } from "@/lib/utils"
import { LessonColumns } from "./LessonColumns"
import { LessonContext } from "./LessonContext"
import { StepBar } from "./StepBar"
import { VERSE_FIT } from "./verse-fit"

/** Phones: the rule's facts, folded away above the examples. */
function RuleFold({ lesson }: { lesson: Lesson }) {
  const { t } = useI18n()
  return (
    <Collapsible className="mb-5 rounded-xl border bg-card">
      <CollapsibleTrigger className="group flex min-h-13 w-full items-center gap-3 rounded-xl px-4 py-1 text-start">
        <span className="min-w-0 flex-1 text-sm font-semibold">{t("The rule at a glance")}</span>
        {lesson.colors.map((c) => (
          <span key={c} className={"size-3 shrink-0 rounded-full bg-" + c} aria-hidden="true" />
        ))}
        {lesson.arabic !== lesson.title && (
          <span className="max-w-[40%] truncate font-quran text-xl leading-[2]" lang="ar" dir="rtl">
            {lesson.arabic}
          </span>
        )}
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent forceMount className="border-t data-[state=closed]:hidden">
        <RuleCard lesson={lesson} bare />
      </CollapsibleContent>
    </Collapsible>
  )
}

function Examples({ list, columns }: { list: Example[]; columns: string }) {
  const { lang } = useI18n()
  const { D } = getCourse(lang)
  return (
    <div className={cn("grid gap-3", VERSE_FIT, list.length > 1 && columns)}>
      {list.map((e) => (
        <article key={e.f} className="example flex min-w-0 flex-col [&>.verse]:flex [&>.verse]:flex-1 [&>.verse]:flex-col [&>.verse>.ar]:my-auto">
          <Verse frag={D.frags[e.f]} play echo gloss note={e.note} />
        </article>
      ))}
    </div>
  )
}

export function ListenStep({ lesson }: { lesson: Lesson }) {
  const { t, tx } = useI18n()
  const wide = useIsDesktop()
  const facts = hasFacts(lesson)
  const aside = wide && facts
  const extra = useRef<HTMLDivElement>(null)

  const main = lesson.examples.length ? lesson.examples : lesson.showcase
  const more = lesson.examples.length ? lesson.showcase : []
  // Two columns when there is room for two lines of Quran side by side.
  const columns = aside ? "xl:grid-cols-2 xl:[&_.ar]:text-[2.25rem]" : "md:grid-cols-2 md:[&_.ar]:text-[2.25rem]"

  function onToggle(e: SyntheticEvent<HTMLDetailsElement>) {
    // Closing the list stops what is playing inside it.
    if (!e.currentTarget.open && extra.current?.querySelector('.is-playing, .is-turn, [aria-pressed="true"]')) getAudio().stop()
  }

  return (
    <>
      <LessonColumns lesson={lesson} aside={aside}>
        <LessonContext lesson={lesson} className="mb-3 short:mb-1" />
        {!wide && facts && <RuleFold lesson={lesson} />}
        {main.length > 0 ? (
          <section className="example-group space-y-4" aria-labelledby="example-heading">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <h2 id="example-heading" className="text-xl font-semibold">
                  {t(more.length ? "Core examples" : "Recitation examples")}
                </h2>
                {main.length > 1 && <PlayAllButton />}
              </div>
              <p className="max-w-[65ch] text-sm text-muted-foreground">
                {t("Read each fragment aloud first. Then press Listen to hear the reciter.")} <span className="tap-hint">{t("Tap any word to hear it on its own.")}</span>
              </p>
            </div>
            <Examples list={main} columns={columns} />
          </section>
        ) : (
          <p className="rounded-xl border p-5 text-center text-muted-foreground">{t("No examples for this lesson. Head to the next step.")}</p>
        )}
        {more.length > 0 && (
          <details className="example-extra group mt-6" onToggle={onToggle}>
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-lg border px-4 text-sm font-semibold hover:bg-accent [&::-webkit-details-marker]:hidden">
              {tx("More examples ({n})", { n: more.length })}
              <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div ref={extra} className="example-group space-y-3 pt-3">
              {more.length > 1 && (
                <div className="flex justify-end">
                  <PlayAllButton />
                </div>
              )}
              <Examples list={more} columns={columns} />
            </div>
          </details>
        )}
        {lesson.practice_link && (
          <p className="mt-6">
            <Button asChild variant="outline" className="h-11">
              <Link to="/reference/signs">{t("See all the signs")}</Link>
            </Button>
          </p>
        )}
      </LessonColumns>
      <StepBar aside={aside} back={{ href: `#/lesson/${lesson.id}/learn`, label: t("Back") }} next={{ href: `#/lesson/${lesson.id}/try`, label: tx("Continue: {step}", { step: t("Practice") }) }} />
    </>
  )
}
