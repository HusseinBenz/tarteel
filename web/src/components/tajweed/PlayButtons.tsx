/* The audio controls. js/audio.js rewrites their `.t` label and aria-pressed, so React renders
 * aria-pressed="false" once and owns the label only as a memoised innerHTML. */
import { useMemo, type MouseEvent } from "react"
import { ListMusic, Play, Repeat2, Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Frag } from "@/engine/data"
import { useStore } from "@/engine/store"
import { getAudio } from "@/lib/audio"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")

function Label({ text }: { text: string }) {
  // Memoised object: React 19 rewrites innerHTML whenever the object changes.
  const html = useMemo(() => ({ __html: escape(text) }), [text])
  return <span className="t" dangerouslySetInnerHTML={html} />
}

const size = (big?: boolean) => cn("px-3.5", big && "h-11 px-5 lg:h-11")
const pressed = "aria-pressed:border-foreground aria-pressed:bg-accent dark:aria-pressed:border-foreground"

/** Playback speed, shared by every clip: 1×, 0.75×, 0.5×. */
export function SpeedButton({ big, className }: { big?: boolean; className?: string }) {
  const { t } = useI18n()
  const speed = useStore().settings.speed + "×"
  return (
    <Button type="button" variant="outline" className={cn(size(big), "min-w-14 tabular-nums", className)} data-speed="" aria-label={t("Playback speed: " + speed)} title={t("Playback speed")}>
      <span dir="ltr">{speed}</span>
    </Button>
  )
}

/** Listen, then recite in the silence that follows. */
export function EchoButton({ frag, big }: { frag: Frag; big?: boolean }) {
  const { t } = useI18n()
  return (
    <Button type="button" variant="outline" className={cn(size(big), pressed, "echo")} data-echo="" data-idle="Listen and repeat" data-frag={frag.id} aria-pressed="false">
      <Repeat2 aria-hidden="true" />
      <Label text={t("Listen and repeat")} />
    </Button>
  )
}

/** Listen, speed, and (echo) listen-and-repeat for one fragment. Outside its <Verse>, it must share
 *  an ancestor with class flash, example, sym-detail or card with that verse. */
export function PlayButtons({ frag, big, echo }: { frag: Frag; big?: boolean; echo?: boolean }) {
  const { t } = useI18n()
  return (
    <span className="play-group">
      <Button type="button" variant="outline" className={cn(size(big), pressed, "play")} data-audio={frag.audio} data-frag={frag.id} aria-pressed="false" aria-label={t("Listen to " + frag.label)}>
        <Play className="icon-idle" aria-hidden="true" />
        <Square className="icon-busy" aria-hidden="true" />
        <Label text={t("Listen")} />
      </Button>
      <SpeedButton big={big} />
      {echo && <EchoButton frag={frag} big={big} />}
    </span>
  )
}

function playAll(e: MouseEvent<HTMLButtonElement>) {
  const button = e.currentTarget
  getAudio().playAll(button, Array.from(button.closest(".example-group")?.querySelectorAll(".play") ?? []))
}

/** Plays, in order, every verse inside the closest ancestor with class "example-group". */
export function PlayAllButton({ className }: { className?: string }) {
  const { t } = useI18n()
  return (
    <Button type="button" variant="outline" className={cn(size(), pressed, "play-all", className)} data-playall="" data-idle="Play all" aria-pressed="false" onClick={playAll}>
      <ListMusic className="icon-idle" aria-hidden="true" />
      <Square className="icon-busy" aria-hidden="true" />
      <Label text={t("Play all")} />
    </Button>
  )
}
