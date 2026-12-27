/* What js/audio.js's recorder is doing, as React state. The take itself lives in audio.js. */
import { useEffect, useState } from "react"
import { getAudio, onAudio } from "@/lib/audio"

function read(seconds = 0) {
  const recorder = getAudio().recorder
  return { supported: recorder.supported, recording: recorder.recording(), has: recorder.has(), seconds }
}

/** turn: changes with every card shown, when the take of the one before has been thrown away. */
export function useRecorder(turn: string) {
  const [state, setState] = useState(read)
  useEffect(
    () =>
      onAudio((name, detail) => {
        if (name === "recording" || name === "recorded" || name === "mic-denied") setState(read(detail?.seconds))
      }),
    [],
  )
  useEffect(() => setState(read()), [turn])
  return state
}
