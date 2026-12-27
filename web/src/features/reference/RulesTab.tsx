/* The rules of levels 0 to 6, and the sheet of one rule: #/reference/rules?rule=ID. */
import { useState, type ReactNode } from "react"
import { RuleCard, Verse } from "@/components/tajweed"
import { Button } from "@/components/ui/button"
import { getCourse, type Lesson } from "@/engine/data"
import { getAudio } from "@/lib/audio"
import { useI18n } from "@/lib/i18n"
import { Rich } from "@/lib/rich"
import { Link } from "@/lib/router"
import { RefSheet, SheetVerse } from "./RefSheet"
import { closeSheet } from "./sheet-history"
import { sheetLink } from "./sheet-link"

const LIST = "/reference/rules"

/** A list of single letters is Quran script; a sentence about letters is ordinary text. */
function Letters({ text }: { text: string }) {
  if (text.split(/\s+/).every((w) => w.length <= 3))
    return (
      <span className="font-quran text-xl leading-8 [word-spacing:0.25em]" lang="ar" dir="rtl">
        {text}
      </span>
    )
  return <Rich>{text}</Rich>
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <span className="flex items-baseline gap-2">
      <span className="w-14 shrink-0 text-xs text-muted-foreground">{term}</span>
      <span className="min-w-0">{children}</span>
    </span>
  )
}

/** The name, followed by the dots of its colors; they never wrap onto a line of their own. */
function Title({ lesson }: { lesson: Lesson }) {
  const cut = lesson.colors.length ? lesson.title.lastIndexOf(" ") + 1 : lesson.title.length
  return (
    <span className="font-medium">
      {lesson.title.slice(0, cut)}
      <span className="whitespace-nowrap">
        {lesson.title.slice(cut)}
        {lesson.colors.map((c) => (
          <span key={c} className={"ms-1.5 inline-block size-2.5 rounded-full bg-" + c} aria-hidden="true" />
        ))}
      </span>
    </span>
  )
}

function Row({ lesson }: { lesson: Lesson }) {
  const { t } = useI18n()
  const length = lesson.counts && lesson.counts !== "—" ? lesson.counts : null
  return (
    <li>
      <a
        {...sheetLink(LIST + "?rule=" + lesson.id, LIST)}
        data-rule={lesson.id}
        aria-haspopup="dialog"
        className="grid gap-x-6 gap-y-1 px-4 py-3 outline-offset-[-2px]! hover:bg-accent lg:grid-cols-[13rem_minmax(0,1fr)_17rem]"
      >
        <span className="flex items-baseline justify-between gap-3 lg:flex-col lg:items-start lg:justify-start lg:gap-0">
          <Title lesson={lesson} />
          {lesson.arabic !== lesson.title && (
            <span className="shrink-0 font-quran text-xl leading-8 text-muted-foreground" lang="ar" dir="rtl">
              {lesson.arabic}
            </span>
          )}
        </span>
        <span className="text-sm text-muted-foreground">
          <Rich>{lesson.summary}</Rich>
        </span>
        {(lesson.letters || length) && (
          <span className="flex flex-col gap-0.5 text-sm">
            {lesson.letters && (
              <Fact term={t("Letters")}>
                <Letters text={lesson.letters} />
              </Fact>
            )}
            {length && (
              <Fact term={t("Length")}>
                <Rich>{length}</Rich>
              </Fact>
            )}
          </span>
        )}
      </a>
    </li>
  )
}

export function RulesList({ ids }: { ids: ReadonlySet<string> }) {
  const { lang, t } = useI18n()
  const { D } = getCourse(lang)
  return (
    <div className="space-y-6">
      {D.levels.map((level) => {
        const shown = level.lessons.filter((id) => ids.has(id))
        if (!shown.length) return null
        return (
          <section key={level.level} aria-labelledby={"ref-level-" + level.level}>
            <h2 id={"ref-level-" + level.level} className="mb-2 text-sm font-medium text-muted-foreground">
              {t("Level " + level.level)} · <span className="text-foreground">{level.title}</span>
            </h2>
            <ul className="divide-y overflow-hidden rounded-xl border">
              {shown.map((id) => (
                <Row key={id} lesson={D.lessons[id]} />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

export function RuleSheet({ ruleId }: { ruleId: string | null }) {
  const { lang, t } = useI18n()
  const { D } = getCourse(lang)
  const current = ruleId && Object.prototype.hasOwnProperty.call(D.lessons, ruleId) ? ruleId : null
  // Keep the last rule on screen while the sheet slides away.
  const [shown, setShown] = useState(current)
  if (current && current !== shown) setShown(current)
  const lesson = shown ? D.lessons[shown] : null
  const example = lesson ? (lesson.examples[0] ?? lesson.showcase[0]) : null
  const frag = example ? D.frags[example.f] : null
  return (
    <RefSheet
      open={!!current}
      onOpenChange={(open) => {
        if (open) return
        getAudio().stop()
        closeSheet(LIST)
      }}
      title={lesson?.title}
      description={lesson && lesson.meaning !== lesson.summary ? <Rich>{lesson.meaning}</Rich> : undefined}
      fallbackFocus={() => document.querySelector<HTMLElement>('[data-rule="' + shown + '"]')}
      footer={
        lesson && (
          <Button asChild className="h-11">
            <Link to={"/lesson/" + lesson.id}>{t("Open the lesson")}</Link>
          </Button>
        )
      }
    >
      {lesson && (
        <div key={lesson.id} className="sym-detail space-y-4">
          <p className="text-base leading-relaxed">
            <Rich>{lesson.summary}</Rich>
          </p>
          <RuleCard lesson={lesson} />
          {frag && (
            <SheetVerse>
              <Verse frag={frag} play note={example?.note} />
            </SheetVerse>
          )}
        </div>
      )}
    </RefSheet>
  )
}
