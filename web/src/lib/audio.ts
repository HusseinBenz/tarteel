/* Access to js/audio.js (window.TarteelAudio). It changes the DOM itself (labels, aria-pressed,
 * word highlighting): React must leave those nodes alone. See web/README.md. */
import type { RecorderEvent, TarteelAudioGlobal } from "@/globals"
import { getState, updateSettings } from "@/engine/store"

export type AudioListener = (name: RecorderEvent, detail?: { seconds?: number; ok?: boolean }) => void

let fallback: TarteelAudioGlobal | undefined
/** A stale page without js/audio.js still plays clips, just without highlighting or recording. */
function makeFallback(): TarteelAudioGlobal {
  const el = () => document.getElementById("player") as HTMLAudioElement | null
  const none = () => {}
  const no = () => false
  return {
    words: (h) => h,
    play: (btn) => {
      const player = el()
      if (!player) return
      player.src = btn.getAttribute("data-audio") || ""
      player.play()?.catch(none)
    },
    playWord: none,
    echo: none,
    playAll: none,
    preload: none,
    on: none,
    stop: () => el()?.pause(),
    setRate: (r) => {
      const player = el()
      if (player) player.defaultPlaybackRate = player.playbackRate = r
    },
    recorder: { supported: false, has: no, recording: no, clear: none, start: none, stop: none, play: none },
  }
}

export function getAudio(): TarteelAudioGlobal {
  return window.TarteelAudio ?? (fallback ??= makeFallback())
}

const listeners = new Set<AudioListener>()
let listening = false
/** Recorder and error events from audio.js. Returns the unsubscribe function (audio.js has none). */
export function onAudio(listener: AudioListener): () => void {
  if (!listening) {
    listening = true
    getAudio().on((name, detail) => listeners.forEach((fn) => fn(name, detail)))
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const SPEEDS = [1, 0.75, 0.5]
export function cycleSpeed(): void {
  const speed = SPEEDS[(SPEEDS.indexOf(getState().settings.speed) + 1) % SPEEDS.length] || 1
  updateSettings({ speed })
  getAudio().setRate(speed)
}

/** The Mushaf text of the clip just started, brought clear of the sticky bars if they hide it. */
export function showVerse(button: Element): void {
  const scope = button.closest(".verse") ?? button.closest(".flash, .example, .sym-detail, .card")
  const text = scope?.querySelector(".ar")
  if (!text) return
  if (text.closest("[role=dialog]")) return text.scrollIntoView({ block: "nearest" })
  const box = text.getBoundingClientRect()
  const top = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0
  const bottom = document.querySelector(".bottom-bar, .tabbar")?.getBoundingClientRect().top ?? window.innerHeight
  if (box.top >= top && box.bottom <= bottom) return
  text.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
}

/** The one delegated listener for play, listen-and-repeat, speed and tapped words. */
export function handleAudioClick(e: MouseEvent): void {
  const target = e.target as Element | null
  if (!target?.closest) return
  const audio = getAudio()
  const play = target.closest("[data-audio]")
  if (play) {
    e.preventDefault()
    audio.play(play)
    showVerse(play)
    return
  }
  const echo = target.closest("[data-echo]")
  if (echo) {
    audio.echo(echo)
    showVerse(echo)
    return
  }
  if (target.closest("[data-speed]")) {
    cycleSpeed()
    return
  }
  // One word of a verse, on its own.
  const word = target.closest<HTMLElement>(".verse.can-tap .w")
  if (word) audio.playWord(word.closest(".verse") as Element, Number(word.dataset.w))
}
