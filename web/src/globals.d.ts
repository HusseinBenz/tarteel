import type { Course } from "@/engine/data"

/** What js/i18n.js puts on window. */
export interface TarteelI18nGlobal {
  text(value: string): string
  use(language: "en" | "ar"): void
  localize(root: Node): void
  messages: Record<string, string>
}

export type RecorderEvent = "recording" | "recorded" | "mic-denied" | "error" | "idle"

/** What js/audio.js puts on window. */
export interface TarteelAudioGlobal {
  words(html: string, n: number | null): string
  play(btn: Element): void
  playWord(verse: Element, index: number): void
  echo(btn: Element): void
  playAll(btn: Element, buttons: Element[]): void
  stop(): void
  setRate(rate: number): void
  preload(src: string): void
  on(listener: (name: RecorderEvent, detail?: { seconds?: number; ok?: boolean }) => void): void
  recorder: {
    supported: boolean
    has(): boolean
    recording(): boolean
    clear(): void
    start(btn?: Element): void
    stop(discard?: boolean): void
    play(btn: Element): void
  }
}

declare global {
  interface Window {
    TARTEEL?: Course
    TARTEEL_AR?: Course
    TarteelI18n?: TarteelI18nGlobal
    TarteelAudio?: TarteelAudioGlobal
  }
}
