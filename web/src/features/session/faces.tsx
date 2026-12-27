/* The two sides of the five card types. A question side never offers audio or tappable words. */
import { Check, CircleCheck, CircleX, X } from "lucide-react"
import { EchoButton, RuleChips, Verse } from "@/components/tajweed"
import { Button } from "@/components/ui/button"
import { getCourse, type Card, type Frag } from "@/engine/data"
import type { Session } from "@/engine/session"
import { useI18n } from "@/lib/i18n"
import { Link } from "@/lib/router"
import { Rich } from "@/lib/rich"
import { cn } from "@/lib/utils"

interface FaceProps {
  card: Card
  frag: Frag | null
  session: Session
}

const prompt = "text-balance text-center text-sm text-muted-foreground sm:text-base"

/** The note of the lesson example this card was built from. */
function ExampleNote({ card }: { card: Card }) {
  const { lang } = useI18n()
  const lesson = card.lesson ? getCourse(lang).D.lessons[card.lesson] : null
  if (!lesson || (card.t !== "r" && card.t !== "i")) return null
  const note = lesson.examples.find((e) => e[card.t as "r" | "i"] === card.id)?.note
  if (!note) return null
  return (
    <p className="rounded-lg bg-muted px-3 py-2 text-sm">
      <Rich>{note}</Rich>
    </p>
  )
}

function LessonLink({ id }: { id: string | null }) {
  const { lang, t } = useI18n()
  if (!id) return null
  const lesson = getCourse(lang).D.lessons[id]
  if (!lesson) return null
  return (
    <p className="text-center text-sm text-muted-foreground">
      {t("Lesson:")}{" "}
      <Link to={"/lesson/" + id} className="inline-flex min-h-11 items-center rounded-sm text-foreground underline underline-offset-4 lg:min-h-8">
        {lesson.title}
      </Link>
    </p>
  )
}

function Swatch({ cls, sample, small }: { cls: string; sample: string; small?: boolean }) {
  return (
    <div
      className={cn("swatch mx-auto grid shrink-0 place-items-center rounded-2xl font-quran leading-none text-[var(--on-swatch)]", small ? "size-24 text-5xl" : "size-36 text-7xl short:size-24 short:text-5xl", "bg-" + cls)}
      lang="ar"
    >
      {sample}
    </div>
  )
}

/** Identify cards: the lessons to choose from; after choosing, marked with an icon and a word. */
function Options({ card, session }: { card: Extract<Card, { t: "i" }>; session: Session }) {
  const { lang, t } = useI18n()
  const { D } = getCourse(lang)
  const answered = session.answered
  return (
    <div className="options grid grid-cols-2 gap-2 short:grid-cols-3 short:gap-1.5" role="group" aria-label={t("Choose the rule")}>
      {session.order?.map((id, i) => {
        const right = !!answered && id === card.lesson
        const wrong = !!answered && id === answered && id !== card.lesson
        return (
          <Button
            key={id}
            type="button"
            variant="outline"
            data-opt={id}
            disabled={!!answered}
            aria-keyshortcuts={!answered && i < 4 ? String(i + 1) : undefined}
            onClick={() => session.answer(id)}
            className={cn(
              "h-auto min-h-12 justify-between gap-2 px-3 py-2 text-start leading-snug whitespace-normal last:odd:col-span-2 disabled:opacity-100 lg:h-auto short:min-h-11 short:py-1 short:last:odd:col-span-1",
              answered && !right && !wrong && "text-muted-foreground shadow-none",
              right && "right border-good bg-good-soft dark:border-good dark:bg-good-soft",
              wrong && "wrong border-bad bg-bad-soft dark:border-bad dark:bg-bad-soft",
            )}
          >
            <span className="min-w-0">
              <span className="block">{D.lessons[id].title}</span>
              {(right || wrong) && (
                <span className={cn("mt-0.5 flex items-center gap-1 text-xs font-normal", right ? "text-good" : "text-bad")}>
                  {right ? <Check aria-hidden="true" className="size-3.5" /> : <X aria-hidden="true" className="size-3.5" />}
                  {t(right ? "Correct" : "Wrong")}
                </span>
              )}
            </span>
            {!answered && i < 4 && (
              <kbd aria-hidden="true" dir="ltr">
                {i + 1}
              </kbd>
            )}
          </Button>
        )
      })}
    </div>
  )
}

export function Front({ card, frag, session }: FaceProps) {
  const { lang, t } = useI18n()
  const { legend, symById } = getCourse(lang)

  if (card.t === "r" && frag)
    return (
      <>
        <p className={prompt}>{t("Say it out loud, then flip the card.")}</p>
        <Verse frag={frag} size="lg" />
      </>
    )
  if (card.t === "i" && frag)
    return (
      <>
        <p className="text-balance text-center text-base font-medium">
          {card.prompt}
          {/* some cards mark no letters, and some Arabic prompts already say which letters are meant */}
          {card.m.includes("tj-mark") && !card.prompt.includes("المحددة") && <span className="text-sm font-normal text-muted-foreground"> {t("(highlighted letters)")}</span>}
        </p>
        <Verse frag={frag} html={card.m} size="lg" />
        <Options card={card} session={session} />
      </>
    )
  if (card.t === "c")
    return (
      <p className="mx-auto max-w-[32ch] text-center text-2xl leading-snug font-semibold text-balance">
        <Rich>{card.q}</Rich>
      </p>
    )
  if (card.t === "s")
    return (
      <>
        <p className={prompt}>{t("What is this sign called, and what does it tell you to do?")}</p>
        <div className="big-sign" lang="ar">
          {symById[card.sym].glyph}
        </div>
      </>
    )
  if (card.t === "k")
    return (
      <>
        <p className={prompt}>{t("Which tajweed rule uses this color?")}</p>
        <Swatch cls={card.cls} sample={legend[card.cls].sample} />
      </>
    )
  return null
}

export function Back({ card, frag, session }: FaceProps) {
  const { lang, t } = useI18n()
  const { D, legend, symById } = getCourse(lang)

  if (card.t === "r" && frag)
    return (
      <>
        <Verse frag={frag} size="lg" gloss tap />
        <div className="flex flex-col items-center gap-2">
          <EchoButton frag={frag} big />
          <p className="text-center text-sm text-muted-foreground">{t("Compare your recitation with the reciter’s.")}</p>
        </div>
        <RuleChips ids={frag.classes} className="justify-center" />
        <ExampleNote card={card} />
        <LessonLink id={card.lesson} />
      </>
    )

  if (card.t === "i" && frag && card.lesson) {
    const ok = session.answered === card.lesson
    const lesson = D.lessons[card.lesson]
    // Telling two similar rules apart is the skill: show what the wrong choice would have needed.
    const chosen = !ok && session.answered ? D.lessons[session.answered] : null
    return (
      <>
        <Verse frag={frag} size="lg" gloss tap />
        <Options card={card} session={session} />
        <div data-focus tabIndex={-1} className={cn("verdict flex scroll-mt-28 scroll-mb-28 items-start gap-2.5 rounded-lg p-3 outline-none", ok ? "bg-good-soft" : "bg-bad-soft")}>
          {ok ? <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-good" /> : <CircleX aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-bad" />}
          <p>
            {t(ok ? "Correct! This is" : "Not quite. This is")} <b>{lesson.title}</b>.
          </p>
        </div>
        <p className="text-base">
          <Rich>{lesson.summary}</Rich>
        </p>
        {chosen && (
          <div className="contrast border-s-2 border-bad ps-3 text-sm">
            <p>
              <span className="text-muted-foreground">{t("You chose")}</span> <b>{chosen.title}</b>
            </p>
            <p className="mt-1 text-muted-foreground">
              <Rich>{chosen.summary}</Rich>
            </p>
          </div>
        )}
        <RuleChips ids={frag.classes} className="justify-center" />
        <ExampleNote card={card} />
      </>
    )
  }

  if (card.t === "c")
    return (
      <>
        <p className="mx-auto max-w-[40ch] text-center text-base text-balance text-muted-foreground">
          <Rich>{card.q}</Rich>
        </p>
        <p className="mx-auto max-w-[44ch] text-center text-xl leading-relaxed text-pretty">
          <Rich>{card.a}</Rich>
        </p>
        <LessonLink id={card.lesson} />
      </>
    )

  if (card.t === "s") {
    const sign = symById[card.sym]
    return (
      <>
        <div className="big-sign" lang="ar">
          {sign.glyph}
        </div>
        <div className="mx-auto max-w-[44ch] space-y-2 text-center">
          <h3 className="text-2xl font-semibold">
            {sign.name}
            {lang !== "ar" && (
              <span className="ms-2 font-normal">
                <span className="ar-inline" lang="ar">
                  {sign.arabic}
                </span>
              </span>
            )}
          </h3>
          <p className="text-muted-foreground">
            <Rich>{sign.meaning}</Rich>
          </p>
          <p className="font-medium">
            <Rich>{sign.action}</Rich>
          </p>
        </div>
        {frag && <Verse frag={frag} play size="sm" note={sign.note} />}
      </>
    )
  }

  if (card.t === "k") {
    const rule = legend[card.cls]
    return (
      <>
        <Swatch cls={card.cls} sample={rule.sample} small />
        <div className="space-y-1 text-center">
          <h3 className="text-2xl font-semibold">{rule.name}</h3>
          {lang !== "ar" && (
            <p className="text-lg text-muted-foreground">
              <span className="ar-inline" lang="ar">
                {rule.arabic}
              </span>
            </p>
          )}
          <p className="pt-1 font-medium">{rule.short}</p>
        </div>
        <LessonLink id={rule.lesson} />
      </>
    )
  }
  return null
}
