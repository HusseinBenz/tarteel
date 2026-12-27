/* "Today's plan": an ordered list of steps with exactly one primary button. */
import type { ReactNode } from "react"
import { ArrowRight, Check, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getCourse } from "@/engine/data"
import { useI18n } from "@/lib/i18n"
import { Link } from "@/lib/router"
import { Rich } from "@/lib/rich"
import { cn } from "@/lib/utils"
import { reviewAction, reviewFacts, reviewTitle } from "@/features/practice/queues"
import { todayPlan, type Plan, type PlanStep } from "./plan"

interface StepView {
  title: ReactNode
  detail: ReactNode
  /** The primary button, when this is the current step. */
  action?: { label: string; to: string }
  /** Where the row leads when it is not the current step. */
  to?: string
  /** A quiet link under a finished step. */
  extra?: { label: ReactNode; to: string }
}

function useStepView(): (step: PlanStep) => StepView {
  const { lang, t, tx } = useI18n()
  const { D } = getCourse(lang)
  const lessonDetail = (id: string) => {
    const l = D.lessons[id]
    return (
      <>
        <span>{t("Level " + l.level)}</span>
        {l.arabic !== l.title && (
          <>
            <span aria-hidden="true"> · </span>
            <span className="ar-inline" lang="ar">
              {l.arabic}
            </span>
          </>
        )}
      </>
    )
  }

  return (step) => {
    switch (step.kind) {
      case "review":
        return {
          title: reviewTitle(step.review, lang, t),
          detail: reviewFacts(step.review, lang, t),
          action: { label: t(reviewAction(step.review)), to: "/practice/all?mine" },
          to: "/practice/all?mine",
        }
      case "lesson": {
        const l = D.lessons[step.id]
        if (step.done)
          return {
            title: <Rich>{tx("Lesson done today: {t}", { t: l.title })}</Rich>,
            detail: lessonDetail(step.id),
            extra: { label: <Rich>{tx("Start the next one: {t}", { t: D.lessons[step.next].title })}</Rich>, to: "/lesson/" + step.next },
          }
        const to = "/lesson/" + step.id + (step.resume === "learn" ? "" : "/" + step.resume)
        return {
          title: <Rich>{tx("Next lesson: {t}", { t: l.title })}</Rich>,
          detail: lessonDetail(step.id),
          action: { label: t(step.resume === "learn" ? "Start lesson" : "Continue lesson"), to },
          to,
        }
      }
      case "goal": {
        const detail = tx("{n} of {goal} reviews", { n: step.reviews, goal: step.goal })
        if (step.done) return { title: t("Today’s goal reached"), detail }
        // A status: no single button can finish it. When it is all that is left, point to Practice.
        return { title: t("Reach today’s goal"), detail, action: { label: t("Practice more"), to: "/practice" } }
      }
    }
  }
}

function Marker({ n, done, current }: { n: number; done: boolean; current: boolean }) {
  const { t } = useI18n()
  return (
    <span
      className={cn(
        "relative z-10 grid size-8 shrink-0 place-items-center rounded-full border bg-card text-sm font-semibold tabular-nums",
        current && "border-foreground border-2",
        done && "border-foreground bg-foreground text-background",
        !done && !current && "text-muted-foreground",
      )}
    >
      {done ? (
        <>
          <Check className="size-4" aria-hidden="true" />
          <span className="sr-only">{t("Done")}</span>
        </>
      ) : (
        n
      )}
    </span>
  )
}

function Row({ step, index, plan, last }: { step: PlanStep; index: number; plan: Plan; last: boolean }) {
  const view = useStepView()(step)
  // With everything done, the button under the list already leads to the next lesson.
  const extra = plan.current === -1 ? undefined : view.extra
  const current = index === plan.current
  const linked = !current && !step.done && !!view.to
  const Title = <span className={cn("block font-semibold", current ? "text-lg leading-7 sm:text-xl" : "text-base", step.done && "text-muted-foreground")}>{view.title}</span>
  return (
    <li aria-current={current ? "step" : undefined} className={cn("plan-step relative flex gap-3 px-4 py-4 sm:gap-4 sm:px-6", current && "py-5")}>
      {!last && <span aria-hidden="true" className="absolute start-8 top-12 -bottom-4 w-px bg-border sm:start-10" />}
      <Marker n={index + 1} done={step.done} current={current} />
      <div className="min-w-0 flex-1">
        {linked ? (
          <Link to={view.to as string} className="rounded-sm after:absolute after:inset-0 hover:underline hover:underline-offset-4">
            {Title}
          </Link>
        ) : (
          Title
        )}
        <p className="mt-0.5 text-sm text-muted-foreground">{view.detail}</p>
        {current && view.action && (
          <Button asChild size="lg" className="mt-4 h-11 w-full text-base sm:w-auto sm:min-w-52 lg:h-11">
            <Link to={view.action.to}>
              {view.action.label}
              <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
        )}
        {extra && (
          <Link to={extra.to} className="mt-1 inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-medium underline underline-offset-4">
            {extra.label}
          </Link>
        )}
      </div>
      {linked && <ChevronRight className="size-5 shrink-0 self-center text-muted-foreground rtl:rotate-180" aria-hidden="true" />}
    </li>
  )
}

export function PlanCard() {
  const { t, tx } = useI18n()
  const plan = todayPlan()
  const complete = !plan.next
  const finished = plan.current === -1
  const total = getCourse().lessonOrder.length
  return (
    <section aria-labelledby="plan-title" className="today-plan overflow-hidden rounded-xl border bg-card">
      <header className="border-b px-4 py-4 sm:px-6">
        <h2 id="plan-title" className="text-xl font-semibold">
          {t(complete ? "Course complete" : finished ? "Done for today" : "Today’s plan")}
        </h2>
        {complete && <p className="mt-1 text-sm text-muted-foreground">{tx("You have finished all {n} lessons. Reviews keep them fresh.", { n: total })}</p>}
      </header>
      <ol>
        {plan.steps.map((step, i) => (
          <Row key={step.kind} step={step} index={i} plan={plan} last={i === plan.steps.length - 1} />
        ))}
      </ol>
      {finished && (
        <div className="border-t px-4 py-4 sm:px-6">
          <Button asChild size="lg" className="h-11 w-full text-base sm:w-auto sm:min-w-52 lg:h-11">
            <Link to={plan.next ? "/lesson/" + plan.next : "/practice"}>
              {t(plan.next ? "Start the next lesson" : "Practice more")}
              <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      )}
      {complete && (
        <p className="border-t px-4 sm:px-6">
          <Link to="/learn" className="flex min-h-12 items-center justify-between gap-2 text-sm font-medium hover:underline hover:underline-offset-4">
            {t("Revisit any lesson in Learn")}
            <ChevronRight className="size-5 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
          </Link>
        </p>
      )}
    </section>
  )
}
