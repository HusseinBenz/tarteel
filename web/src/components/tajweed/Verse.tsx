/* A fragment of the Quran with its reference. js/audio.js lights its words and sets classes on
 * the .verse element, so the element's className never changes after mount and its word HTML is
 * memoised. A different fragment (or tap, or html) mounts a new element. */
import { memo, useMemo, useState } from "react"
import type { Frag } from "@/engine/data"
import { getAudio } from "@/lib/audio"
import { useI18n } from "@/lib/i18n"
import { Rich } from "@/lib/rich"
import { PlayButtons } from "./PlayButtons"

export interface VerseProps {
  frag: Frag
  /** Replaces frag.html, e.g. the marked letters of an identify card. */
  html?: string
  /** Show the play controls (also makes words tappable). */
  play?: boolean
  /** With play: add "Listen and repeat". */
  echo?: boolean
  /** Words can be tapped to hear them. Never on the question side of a card. */
  tap?: boolean
  /** Word-by-word meaning. */
  gloss?: boolean
  note?: string | null
  size?: "sm" | "md" | "lg"
}

function VerseElement({ frag, html, play, echo, tap, gloss, note, size = "md" }: VerseProps) {
  const { t } = useI18n()
  const [className] = useState(() => (play || tap ? "verse can-tap" : "verse"))
  const [textClass] = useState(() => (size === "md" ? "ar" : "ar " + size))
  const source = html || frag.html
  const count = frag.timing ? frag.timing.words.length : null
  const words = useMemo(() => ({ __html: getAudio().words(source, count) }), [source, count])
  const ayahs = frag.ayah + (frag.ayah_end ? "–" + frag.ayah_end : "")
  return (
    <div className={className} data-frag={frag.id}>
      <div className={textClass} lang="ar" dir="rtl" dangerouslySetInnerHTML={words} />
      <div className="verse-foot">
        <p className="label">
          <span>{t("Surah " + frag.surah_name)}</span>
          <span className="surah-ar" lang="ar">
            {frag.surah_arabic}
          </span>
          <span>{t("· " + (frag.ayah_end ? "Verses " : "Verse ") + ayahs)}</span>
          <span className="tag" dir="ltr">
            {frag.surah}:{ayahs}
          </span>
          {!frag.whole_verse && <span className="tag">{t("part of the verse")}</span>}
          {frag.page ? <span className="tag">{t("Mushaf p. " + frag.page)}</span> : null}
        </p>
        {play && (
          <div className="verse-actions">
            <PlayButtons frag={frag} echo={echo} />
          </div>
        )}
      </div>
      {gloss && frag.gloss && (
        <div className="gloss" dir="auto">
          {frag.gloss}
        </div>
      )}
      {note && (
        <div className="note">
          <Rich>{note}</Rich>
        </div>
      )}
    </div>
  )
}

export const Verse = memo(function Verse(props: VerseProps) {
  return <VerseElement key={[props.frag.id, props.play || props.tap ? 1 : 0, props.size, props.html ?? ""].join("|")} {...props} />
})
