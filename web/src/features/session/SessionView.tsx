/* One sitting of cards. The queue and the grading are useSession's; this is its screen.
 * On its own it renders the focus layout; inside a FocusShell (the lesson's Practice step) it
 * only adds its progress to that top bar. */
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react"
import { BottomBar, FocusShell, FocusStatus, useInFocusShell } from "@/components/layout/FocusShell"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { useSession, type Session } from "@/engine/session"
import type { Grade } from "@/engine/srs"
import { useStore } from "@/engine/store"
import { getAudio, showVerse } from "@/lib/audio"
import { useI18n } from "@/lib/i18n"
import { AnswerBar } from "./AnswerBar"
import { DoneScreen } from "./DoneScreen"
import { Back, Front } from "./faces"
import { KindLabel } from "./KindLabel"
import { useRecorder } from "./useRecorder"

/** A double tap, or an eager second key, must not act on what has only just appeared: the new
 *  button is often where the old one was. */
const INPUT_PAUSE = 400

export interface SessionViewProps {
  /** Card ids, read on mount: give the view a key to start another sitting. */
  ids: string[]
  /** Where ✕ leads, with "#". */
  exitHref: string
  title: string
  /** After a sitting: what is still waiting. Offered as "Continue with n more". */
  more?: () => string[]
  /** Called after "Continue with n more" has taken what `more` returned. */
  onMore?: () => void
  /** Called once when the sitting ends. With it, the summary has no "Back to review" link. */
  onFinish?: () => void
  /** The summary's title, instead of "Session complete"; with it the summary has no mascot. */
  heading?: string
  /** Shown under the summary, in place of the default actions. */
  footer?: ReactNode
}

export function SessionView(props: SessionViewProps) {
  const inShell = useInFocusShell()
  const session = useSession(props.ids, { more: props.more })
  const body = <SessionBody {...props} session={session} />
  return inShell ? (
    body
  ) : (
    <FocusShell exitHref={props.exitHref} title={props.title}>
      {body}
    </FocusShell>
  )
}

function SessionBody({ session, exitHref, onMore, onFinish, heading, footer }: SessionViewProps & { session: Session }) {
  const { t, tx } = useI18n()
  const { autoplay } = useStore().settings
  const { card, frag, phase, done, total, answered } = session
  const root = useRef<HTMLDivElement>(null)
  // Changes with every side of every card, also when "Again" brings the same card straight back.
  const turn = card ? `${card.id}|${done + session.again}|${phase}` : "done"
  const recorder = useRecorder(card ? `${card.id}|${done + session.again}` : "done")

  const shownAt = useRef(0)
  useLayoutEffect(() => {
    shownAt.current = performance.now()
  }, [turn])
  const tooSoon = () => performance.now() - shownAt.current < INPUT_PAUSE
  const paused =
    <A extends unknown[]>(act: (...args: A) => void) =>
    (...args: A) => {
      if (!tooSoon()) act(...args)
    }
  // What the card and its controls call.
  const guarded: Session = { ...session, reveal: paused(session.reveal), answer: paused(session.answer) }

  // A take belongs to one card, even when the same one comes next.
  const grade = (g: Grade) => {
    if (phase !== "answer" || tooSoon()) return
    getAudio().recorder.clear()
    session.grade(g)
  }
  const continueIdentify = () => {
    if (card?.t !== "i" || !answered || tooSoon()) return
    getAudio().recorder.clear()
    session.continueIdentify()
  }

  const finished = useRef(false)
  useEffect(() => {
    if (phase !== "done") finished.current = false
    else if (total && !finished.current) {
      finished.current = true
      onFinish?.()
    }
  }, [phase])

  // After a flip or a grade the button that was used is gone: keep the learner's place.
  const shown = useRef(turn)
  useEffect(() => {
    if (shown.current === turn) return
    shown.current = turn
    const target = root.current?.querySelector<HTMLElement>("[data-focus]")
    // On a short screen the verse stays in view; the chosen options already say right or wrong.
    const verdict = card?.t === "i" && phase === "answer" && !window.matchMedia("(max-height: 500px)").matches
    if (!verdict) window.scrollTo(0, 0)
    target?.focus({ preventScroll: true })
    if (verdict) target?.scrollIntoView({ block: "nearest" })
  }, [turn])

  useEffect(() => {
    if (phase !== "answer" || !autoplay) return
    const button = root.current?.querySelector("[data-audio]")
    if (button) getAudio().play(button)
  }, [turn])

  const keys = useRef({ session: guarded, grade, continueIdentify })
  keys.current = { session: guarded, grade, continueIdentify }
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      // Not while the color key, the search or another dialog is open, and not while typing.
      if (document.querySelector("[role=dialog], [role=alertdialog], [role=menu]")) return
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return
      const { session: s, grade, continueIdentify } = keys.current
      if (!s.card) return
      // A key held down acts once; this also stops a focused button from firing again and again.
      if (e.repeat && /^([1-4]| |Enter)$/.test(e.key)) return e.preventDefault()
      if (e.key === " " || e.key === "Enter") {
        if (target.closest("button, a, summary")) return // native activation
        e.preventDefault()
        if (s.card.t === "i") continueIdentify()
        else s.reveal()
      } else if (/^[1-4]$/.test(e.key)) {
        if (s.card.t === "i" && !s.answered) {
          const option = s.order?.[Number(e.key) - 1]
          if (option) s.answer(option)
        } else grade((Number(e.key) - 1) as Grade)
      } else if (e.key.toLowerCase() === "p") {
        const button = root.current?.querySelector("[data-audio]")
        if (!button) return
        getAudio().play(button)
        showVerse(button)
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  const more = () => {
    session.more()
    onMore?.()
  }

  const bar = card && !(card.t === "i" && phase === "front")

  return (
    // The scroll margins keep a focused control of the card clear of the two sticky bars.
    <div
      ref={root}
      className="session flex flex-1 flex-col [&_section_:is(a,button)]:scroll-mt-28 [&_section_:is(a,button)]:scroll-mb-60 short:[&_section_:is(a,button)]:scroll-mt-14 short:[&_section_:is(a,button)]:scroll-mb-20"
      // The summary's buttons can appear under the finger that gave the last grade.
      onClickCapture={(e) => {
        if (card || !tooSoon()) return
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      <FocusStatus>
        {total > 0 && (
          <div className="session-top flex items-center gap-3">
            <Progress value={(100 * done) / total} className="h-1.5 flex-1" aria-label={t("Review progress")} />
            <span className="count text-sm text-muted-foreground">
              {done}/{total}
            </span>
          </div>
        )}
      </FocusStatus>

      {!total ? (
        // Every card type is switched off.
        <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 py-6 text-center">
          <h2 className="text-2xl font-semibold">{t("No cards selected")}</h2>
          <p className="text-muted-foreground">{t("Turn some card types back on in the settings.")}</p>
          <Button asChild variant="outline">
            <a href="#/settings">{t("Open settings")}</a>
          </Button>
          {footer}
        </div>
      ) : !card ? (
        <DoneScreen session={session} exitHref={exitHref} onMore={more} noBack={!!onFinish} heading={heading} footer={footer} />
      ) : (
        // "flash" holds the card and its controls: audio.js finds a button's verse through it.
        <div
          className="flash flex flex-1 flex-col [&_.ar.lg]:text-[length:clamp(2.75rem,12vw,4.25rem)] data-[long=true]:[&_.ar.lg]:text-[length:clamp(2.25rem,8.5vw,3.5rem)]"
          // The text is the center of the card: as large as its length allows.
          data-long={!!frag && frag.plain.split(" ").length > 5}
        >
          <section
            // The answered identify card sends the focus to its verdict instead.
            {...(card.t === "i" && phase === "answer" ? {} : { "data-focus": true })}
            tabIndex={-1}
            aria-labelledby="card-side"
            className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 pb-4 outline-none short:gap-2 short:pb-2"
          >
            <h2 id="card-side" className="sr-only">
              {tx(phase === "front" ? "Question. {done} of {total} done." : "Answer. {done} of {total} done.", { done, total })}
            </h2>
            <KindLabel card={card} hideSource={card.t === "i" && phase === "front"} />
            {phase === "front" ? (
              <div
                key={turn}
                className="flex flex-1 flex-col justify-center gap-4 data-[act=flip]:cursor-pointer short:gap-2"
                // As before: the whole question side flips the card (the keyboard has the button).
                data-act={card.t === "i" ? undefined : "flip"}
                onClick={card.t === "i" ? undefined : guarded.reveal}
              >
                <Front card={card} frag={frag} session={guarded} />
              </div>
            ) : (
              <div key={`${card.id}|${done + session.again}|answer`} className="flex flex-1 flex-col justify-center gap-4 short:justify-start short:gap-2">
                <Back card={card} frag={frag} session={guarded} />
              </div>
            )}
          </section>
          {bar && (
            <BottomBar>
              <div className="mx-auto w-full max-w-xl short:max-w-none">
                <AnswerBar card={card} frag={frag} session={guarded} recorder={recorder} onGrade={grade} onContinue={continueIdentify} />
              </div>
            </BottomBar>
          )}
        </div>
      )}
    </div>
  )
}
