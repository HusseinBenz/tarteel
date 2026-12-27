/* Meet the rule: the sentence to remember, then hear it, then how it works and how to do it. */
import type { ReactNode } from "react"
import { RuleCard, RuleChips, Verse, hasDetails, hasFacts, hasNoColor } from "@/components/tajweed"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { getCourse, type Lesson } from "@/engine/data"
import { useI18n } from "@/lib/i18n"
import { useIsDesktop } from "@/lib/media"
import { Rich } from "@/lib/rich"
import { LessonColumns } from "./LessonColumns"
import { LessonContext } from "./LessonContext"
import { StepBar } from "./StepBar"
import { VERSE_FIT } from "./verse-fit"

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Intro({ lesson, wide, facts }: { lesson: Lesson; wide: boolean; facts: boolean }) {
  const { t } = useI18n()
  const noColor = hasNoColor(lesson)
  const showArabic = lesson.arabic !== lesson.title && !(wide && facts)
  return (
    <header className="space-y-2 lg:space-y-3">
      <div className="flex items-center justify-between gap-4">
        {/* In the Arabic edition the meaning is often the summary itself, which follows. */}
        <LessonContext lesson={lesson} meaning={lesson.meaning !== lesson.summary} className="min-w-0" />
        {showArabic && (
          <p className="max-w-[45%] shrink-0 text-end font-quran text-2xl leading-[1.8]" lang="ar" dir="rtl">
            {lesson.arabic}
          </p>
        )}
      </div>
      <p className="summary-line text-2xl leading-snug font-semibold text-pretty lg:text-3xl lg:leading-snug [&_.ar-inline]:leading-none">
        <Rich>{lesson.summary}</Rich>
      </p>
      {/* beside a rule card, the colors are on it */}
      {!(wide && facts) && lesson.colors.length > 0 && <RuleChips ids={lesson.colors} className="pt-1" />}
      {!(wide && facts) && noColor && <p className="text-sm text-muted-foreground">{t("This rule has no color in the Mushaf: you spot it by its letters.")}</p>}
    </header>
  )
}

function Extras({ lesson }: { lesson: Lesson }) {
  const { t } = useI18n()
  const groups = [
    { id: "tips", title: t("Tips"), items: lesson.tips },
    { id: "mistakes", title: t("Common slips"), items: lesson.mistakes },
  ].filter((g) => g.items.length)
  if (!groups.length) return null
  return (
    // forceMount keeps the text in the page (find-in-page, printing); closed items are hidden.
    <Accordion type="multiple" className="border-y [&_[data-slot=accordion-content][data-state=closed]]:hidden">
      {groups.map((g) => (
        <AccordionItem key={g.id} value={g.id}>
          <AccordionTrigger className="min-h-12 items-center text-base font-semibold hover:no-underline">
            <span>
              {g.title} <span className="ms-1 text-sm font-normal text-muted-foreground tabular-nums">{g.items.length}</span>
            </span>
          </AccordionTrigger>
          <AccordionContent forceMount>
            <ul className="list-disc space-y-2 ps-5 text-[0.9375rem] leading-relaxed marker:text-muted-foreground">
              {g.items.map((x, i) => (
                <li key={i}>
                  <Rich>{x}</Rich>
                </li>
              ))}
            </ul>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

export function LearnStep({ lesson }: { lesson: Lesson }) {
  const { lang, t, tx } = useI18n()
  const { D, lessonOrder } = getCourse(lang)
  const wide = useIsDesktop()
  const facts = hasFacts(lesson)
  const aside = wide && facts
  const first = lesson.examples[0] || lesson.showcase[0]
  const previous = lessonOrder[lessonOrder.indexOf(lesson.id) - 1]

  return (
    <>
      <LessonColumns lesson={lesson} aside={aside}>
        <div className="space-y-8">
          <div className="space-y-5">
            <Intro lesson={lesson} wide={wide} facts={facts} />
            {/* Sound and sight together: the first example plays right beside the explanation. */}
            {first && (
              <Section title={t("Hear it first")}>
                <div className={VERSE_FIT}>
                  <Verse frag={D.frags[first.f]} play echo gloss note={first.note} />
                </div>
              </Section>
            )}
          </div>
          {!wide && hasDetails(lesson) && <RuleCard lesson={lesson} colorsClassName="hidden" hideName />}
          <Section title={t("How it works")}>
            <div className="max-w-[65ch] space-y-3 text-base leading-relaxed">
              {lesson.explain.map((p, i) => (
                <p key={i}>
                  <Rich>{p}</Rich>
                </p>
              ))}
            </div>
          </Section>
          {lesson.how.length > 0 && (
            <Section title={t("How to do it")}>
              <ol className="max-w-[65ch] space-y-3">
                {lesson.how.map((x, i) => (
                  <li key={i} className="flex gap-3 text-base leading-relaxed">
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold tabular-nums" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <Rich>{x}</Rich>
                    </span>
                  </li>
                ))}
              </ol>
            </Section>
          )}
          <Extras lesson={lesson} />
        </div>
      </LessonColumns>
      <StepBar
        aside={aside}
        back={previous ? { href: "#/lesson/" + previous, label: t("Previous lesson") } : undefined}
        next={{ href: `#/lesson/${lesson.id}/see`, label: tx("Continue: {step}", { step: t("Listen") }) }}
      />
    </>
  )
}
