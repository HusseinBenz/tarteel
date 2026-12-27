/* The controls under a card: flip, grade or continue, within thumb reach. */
import { PlayButtons } from "@/components/tajweed"
import { Button } from "@/components/ui/button"
import type { Card, Frag } from "@/engine/data"
import type { Session } from "@/engine/session"
import { fmtInterval, nextInterval, type Grade } from "@/engine/srs"
import { useStore } from "@/engine/store"
import { useI18n } from "@/lib/i18n"
import { RecordControls } from "./RecordControls"
import type { useRecorder } from "./useRecorder"

const GRADES = ["Again", "Hard", "Good", "Easy"] as const

function Grades({ card, onGrade }: { card: Card; onGrade: (g: Grade) => void }) {
  const { t } = useI18n()
  const stored = useStore().cards[card.id]
  return (
    <div className="space-y-2 short:max-w-80 short:flex-1 short:space-y-0">
      <p className="grade-ask text-center text-sm text-muted-foreground short:sr-only" id="grade-ask">
        {t(card.t === "r" ? "How close was your recitation?" : "How well did you know it?")}
      </p>
      <div className="grades grid grid-cols-4 gap-2" role="group" aria-labelledby="grade-ask">
        {GRADES.map((label, g) => (
          <Button key={label} type="button" variant="outline" className="grade h-auto min-h-14 flex-col gap-0.5 px-1 py-1.5 lg:h-auto short:min-h-11 short:gap-0 short:py-0.5" data-grade={g} aria-keyshortcuts={String(g + 1)} onClick={() => onGrade(g as Grade)}>
            <span className="text-sm font-semibold">{t(label)}</span>
            <span className="flex items-center justify-center gap-1.5 text-xs font-normal whitespace-nowrap text-muted-foreground">
              {t(fmtInterval(nextInterval(stored, g as Grade)))}
              <kbd aria-hidden="true" dir="ltr">
                {g + 1}
              </kbd>
            </span>
          </Button>
        ))}
      </div>
    </div>
  )
}

function KeyHint() {
  const { t } = useI18n()
  return (
    <p className="hint-keys hidden text-center text-xs text-muted-foreground lg:[@media(hover:hover)]:block short:hidden!">
      {t("Keys:")} <kbd>{t("Space")}</kbd> {t("flip ·")} <span dir="ltr" className="inline-block"><kbd>1</kbd>–<kbd>4</kbd></span> {t("grade ·")} <kbd>P</kbd> {t("play")}
    </p>
  )
}

export interface AnswerBarProps {
  card: Card
  frag: Frag | null
  session: Session
  recorder: ReturnType<typeof useRecorder>
  onGrade: (g: Grade) => void
  onContinue: () => void
}

export function AnswerBar({ card, frag, session, recorder, onGrade, onContinue }: AnswerBarProps) {
  const { t } = useI18n()
  const front = session.phase === "front"

  if (card.t === "i") {
    if (front) return null
    return (
      <div className="flex flex-wrap items-center justify-center gap-2">
        {frag && <PlayButtons frag={frag} big />}
        <Button type="button" className="h-12 min-w-40 flex-1 text-base lg:h-12 short:h-11" data-act="continue" aria-keyshortcuts="Space" onClick={onContinue}>
          {t("Continue")} <kbd aria-hidden="true">{t("Space")}</kbd>
        </Button>
      </div>
    )
  }

  // On a short screen (a phone held sideways) each side's controls share one row.
  if (front)
    return (
      <div className="space-y-2 short:flex short:items-center short:gap-2 short:space-y-0">
        {card.t === "r" && recorder.supported && (
          <div className="flex flex-wrap justify-center gap-2 short:flex-nowrap">
            <RecordControls recorder={recorder} />
          </div>
        )}
        <Button type="button" className="h-12 w-full text-base lg:h-12 short:h-11 short:min-w-0 short:flex-1" data-act="flip" aria-keyshortcuts="Space" onClick={session.reveal}>
          {t("Show answer")} <kbd aria-hidden="true">{t("Space")}</kbd>
        </Button>
        {card.t === "r" && recorder.supported && <p className="text-center text-xs text-muted-foreground short:hidden">{t("Recordings stay on this device.")}</p>}
        <KeyHint />
      </div>
    )

  return (
    <div className="space-y-3 short:flex short:items-center short:justify-center short:gap-3 short:space-y-0">
      {card.t === "r" && frag && (
        // The reciter, then you: side by side where there is room, else one row each.
        <div className="flex flex-wrap items-center justify-center gap-2 short:flex-nowrap">
          <PlayButtons frag={frag} big />
          {recorder.supported && (
            <div className="flex justify-center gap-2">
              <RecordControls recorder={recorder} tight />
            </div>
          )}
        </div>
      )}
      <Grades card={card} onGrade={onGrade} />
      <KeyHint />
    </div>
  )
}
