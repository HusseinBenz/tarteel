/* One sitting of cards: the queue logic of the old startSession(), without its markup. */
import { useCallback, useEffect, useRef, useState } from "react"
import { useI18n } from "@/lib/i18n"
import { getAudio } from "@/lib/audio"
import { getCourse, type Card, type Frag } from "./data"
import { grade as gradeCard, shuffle, type Grade } from "./srs"

export interface SessionState {
  /** The cards this sitting started with. */
  ids: string[]
  queue: string[]
  total: number
  done: number
  again: number
  missed: string[]
  cur: string | null
  revealed: boolean
  /** Identify cards: the lesson id the learner chose. */
  answered: string | null
  /** Identify cards: the options, shuffled. */
  order: string[] | null
}

/** Take the next card off the queue. */
export function advance(s: SessionState): SessionState {
  const [cur = null, ...queue] = s.queue
  const card = cur ? getCourse().cardById[cur] : null
  return { ...s, queue, cur, revealed: false, answered: null, order: card?.t === "i" ? shuffle(card.opts) : null }
}

export function startState(ids: readonly string[]): SessionState {
  return advance({ ids: ids.slice(), queue: ids.slice(), total: ids.length, done: 0, again: 0, missed: [], cur: null, revealed: false, answered: null, order: null })
}

/** May the current card be graded yet? */
export function canGrade(s: SessionState): boolean {
  if (!s.cur) return false
  return s.revealed || (getCourse().cardById[s.cur].t === "i" && !!s.answered)
}

/** The queue after grading: "Again" returns after three cards and does not count as done. */
export function gradeState(s: SessionState, g: Grade): SessionState {
  const cur = s.cur as string
  if (g !== 0) return advance({ ...s, done: s.done + 1 })
  const queue = s.queue.slice()
  queue.splice(Math.min(3, queue.length), 0, cur)
  return advance({ ...s, queue, again: s.again + 1, missed: s.missed.includes(cur) ? s.missed : [...s.missed, cur] })
}

export interface Session {
  /** The card on screen, in the current language; null when the sitting is over. */
  card: Card | null
  /** Its verse fragment, if it has one (r, i, and signs with an example). */
  frag: Frag | null
  phase: "front" | "answer" | "done"
  order: string[] | null
  answered: string | null
  done: number
  total: number
  again: number
  /** Percentage of cards never graded "Again". */
  firstTry: number
  /** When done: how many cards "Continue" would bring. */
  moreCount: number
  reveal(): void
  /** Identify cards: choose a lesson. */
  answer(lessonId: string): void
  grade(g: Grade): void
  /** Identify cards: grade from the answer given, and move on. */
  continueIdentify(): void
  /** The same cards again, shuffled. */
  restart(): void
  /** Continue with the next batch from opts.more. */
  more(): void
}

/** Runs one sitting. `ids` is read when the component mounts: give it a key to start another. */
export function useSession(ids: string[], opts: { more?: () => string[] } = {}): Session {
  const { lang } = useI18n()
  const [s, setState] = useState(() => startState(ids))
  // Grading writes to storage, so it happens in event handlers, on the latest state.
  const ref = useRef(s)
  ref.current = s
  const set = useCallback((next: SessionState) => {
    ref.current = next
    setState(next)
  }, [])

  const { cardById, symById, D } = getCourse(lang)
  const fragOf = (card: Card | undefined | null): Frag | null => {
    if (!card) return null
    const id = card.t === "r" || card.t === "i" ? card.f : card.t === "s" ? symById[card.sym].f : null
    return id ? D.frags[id] : null
  }
  const card = s.cur ? cardById[s.cur] : null
  const frag = fragOf(card)

  // Have this card's clip, and the next one's, ready before they are asked for.
  const nextSrc = fragOf(s.queue[0] ? cardById[s.queue[0]] : null)?.audio
  useEffect(() => {
    const audio = getAudio()
    if (frag) audio.preload(frag.audio)
    if (nextSrc) audio.preload(nextSrc)
  }, [frag?.audio, nextSrc])

  // A take belongs to one card, and nothing plays on after the sitting is left.
  useEffect(
    () => () => {
      getAudio().stop()
      getAudio().recorder.clear()
    },
    [s.cur],
  )

  const reveal = () => {
    const now = ref.current
    if (!now.cur || now.revealed) return
    const audio = getAudio()
    if (audio.recorder.recording()) audio.recorder.stop()
    set({ ...now, revealed: true })
  }
  const answer = (lessonId: string) => {
    const now = ref.current
    if (!now.cur || now.answered || cardById[now.cur].t !== "i") return
    set({ ...now, answered: lessonId, revealed: true })
  }
  const grade = (g: Grade) => {
    const now = ref.current
    if (!canGrade(now)) return
    getAudio().stop()
    gradeCard(now.cur as string, g)
    set(gradeState(now, g))
  }
  const continueIdentify = () => {
    const now = ref.current
    const c = now.cur ? cardById[now.cur] : null
    if (c?.t === "i" && now.answered) grade(now.answered === c.lesson ? 2 : 0)
  }
  const begin = (list: string[]) => {
    getAudio().stop()
    set(startState(list))
  }

  const phase = !s.cur ? "done" : s.revealed ? "answer" : "front"
  return {
    card,
    frag,
    phase,
    order: s.order,
    answered: s.answered,
    done: s.done,
    total: s.total,
    again: s.again,
    firstTry: s.total ? Math.round((100 * (s.total - s.missed.length)) / s.total) : 100,
    moreCount: phase === "done" && opts.more ? opts.more().length : 0,
    reveal,
    answer,
    grade,
    continueIdentify,
    restart: () => begin(shuffle(ref.current.ids)),
    more: () => {
      const list = opts.more?.() ?? []
      if (list.length) begin(list)
    },
  }
}
