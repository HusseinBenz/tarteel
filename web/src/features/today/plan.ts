/* Today's plan: at most three steps in this order: due reviews, the next lesson, the daily goal.
 * The first unfinished step is the one the page asks the learner to do.
 * There is no "Reviews done" step: the stored history does not say whether a review was of a due
 * card, and nothing is ticked that may not have happened. */
import { getCourse, type Step } from "@/engine/data"
import { nextLesson } from "@/engine/progress"
import { dayKey, reviewsToday } from "@/engine/srs"
import { getState } from "@/engine/store"
import { review, type Review } from "@/features/practice/queues"

export type PlanStep =
  | { kind: "review"; done: false; review: Review }
  /** next: the lesson after the one finished today. */
  | { kind: "lesson"; done: true; id: string; next: string }
  | { kind: "lesson"; done: false; id: string; resume: Step }
  | { kind: "goal"; done: boolean; reviews: number; goal: number }

export interface Plan {
  steps: PlanStep[]
  /** The step to do now; -1 when all are done. */
  current: number
  next: string | null
}

/** The lesson finished most recently today, if any. */
function finishedToday(): string | null {
  const today = dayKey()
  let best: string | null = null
  let at = 0
  for (const [id, record] of Object.entries(getState().lessons)) {
    if (record?.done && record.at && record.at > at && dayKey(new Date(record.at)) === today) {
      best = id
      at = record.at
    }
  }
  return best && getCourse().D.lessons[best] ? best : null
}

/** Where the learner stopped in an unfinished lesson. */
function resumeStep(id: string): Step {
  const seen = getState().lessons[id]?.seen
  return seen?.try ? "try" : seen?.see ? "see" : "learn"
}

export function todayPlan(): Plan {
  const now = review()
  const next = nextLesson()
  const reviews = reviewsToday()
  const { goal, sessionSize } = getState().settings
  const steps: PlanStep[] = []

  // Due cards make a review step. After the course, new cards are worth a step too.
  const waiting = now.free ? now.due > 0 && reviews < (sessionSize || 20) : now.due > 0 || (!next && now.size > 0)
  if (waiting && now.size > 0) steps.push({ kind: "review", done: false, review: now })

  if (next) {
    const today = finishedToday()
    steps.push(today ? { kind: "lesson", done: true, id: today, next } : { kind: "lesson", done: false, id: next, resume: resumeStep(next) })
  }

  steps.push({ kind: "goal", done: reviews >= (goal || 20), reviews, goal: goal || 20 })

  return { steps, current: steps.findIndex((s) => !s.done), next }
}
