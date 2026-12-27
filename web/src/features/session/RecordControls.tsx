/* Record yourself, then compare: the learner's own recitation next to the reciter's. */
import { Mic, Play, Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getAudio } from "@/lib/audio"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import type { useRecorder } from "./useRecorder"

const time = (s: number) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0")

/** tight: on a short screen, where these share a row with the grades, the buttons are icons. */
export function RecordControls({ recorder, tight }: { recorder: ReturnType<typeof useRecorder>; tight?: boolean }) {
  const { t } = useI18n()
  const { recording, has, seconds } = recorder
  if (!recorder.supported) return null
  const again = has && !recording
  return (
    <>
      {again && (
        <Button
          key="mine"
          type="button"
          variant="outline"
          className={cn("h-11 px-4 aria-pressed:border-foreground aria-pressed:bg-accent lg:h-11 dark:aria-pressed:border-foreground", tight && "short:w-11 short:px-0")}
          data-act="rec-play"
          // audio.js sets it while the take plays
          aria-pressed="false"
          onClick={(e) => getAudio().recorder.play(e.currentTarget)}
        >
          <Play aria-hidden="true" />
          <span className={cn(tight && "short:sr-only")}>{t("My recitation")}</span>
        </Button>
      )}
      {/* One button for start, stop and again, so the keyboard focus stays on it. */}
      <Button
        key="record"
        type="button"
        variant="outline"
        className={cn("h-11 px-4 lg:h-11", recording && "border-foreground dark:border-foreground", tight && (recording ? "short:px-3" : "short:w-11 short:px-0"))}
        data-act={recording ? "rec-stop" : "rec-start"}
        title={again ? t("Record again") : undefined}
        onClick={(e) => {
          const audio = getAudio()
          if (audio.recorder.recording()) audio.recorder.stop()
          else {
            audio.recorder.clear()
            audio.recorder.start(e.currentTarget)
          }
        }}
      >
        {recording ? <Square className="fill-bad text-bad motion-safe:animate-pulse" aria-hidden="true" /> : <Mic aria-hidden="true" />}
        <span className={cn(tight && "short:sr-only")}>{t(recording ? "Stop recording" : has ? "Record again" : "Record yourself")}</span>
        {recording && (
          <span className="tabular-nums" dir="ltr">
            {time(seconds)}
          </span>
        )}
      </Button>
    </>
  )
}
