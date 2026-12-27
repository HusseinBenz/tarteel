/* Learn · Listen · Practice, in the top bar. A step already visited shows a check. */
import { Check } from "lucide-react"
import type { Step } from "@/engine/data"
import type { LessonState } from "@/engine/store"
import { useI18n } from "@/lib/i18n"
import { Link } from "@/lib/router"
import { cn } from "@/lib/utils"

export const STEPS: { step: Step; label: string }[] = [
  { step: "learn", label: "Learn" },
  { step: "see", label: "Listen" },
  { step: "try", label: "Practice" },
]

export function Stepper({ id, step, seen }: { id: string; step: Step; seen: LessonState["seen"] }) {
  const { t } = useI18n()
  return (
    <nav aria-label={t("Lesson steps")} className="steps">
      <ol className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1 short:p-0.5">
        {STEPS.map(({ step: s, label }, i) => {
          const current = s === step
          const done = !current && !!seen?.[s]
          return (
            <li key={s}>
              <Link
                to={`/lesson/${id}/${s}`}
                aria-current={current ? "step" : undefined}
                className={cn(
                  "step flex min-h-11 items-center justify-center gap-2 rounded-md px-2 text-sm lg:min-h-8 lg:min-w-28 short:min-h-10 short:gap-1.5 short:lg:min-w-0",
                  current ? "bg-background font-semibold shadow-sm dark:bg-accent-foreground/15" : "text-muted-foreground hover:text-foreground",
                  done && "done",
                )}
              >
                <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border text-[0.6875rem] tabular-nums", current ? "border-foreground bg-foreground text-background" : done ? "border-foreground/40 text-foreground" : "border-current")} aria-hidden="true">
                  {done ? <Check className="size-3" /> : i + 1}
                </span>
                {t(label)}
                {done && <span className="sr-only">, {t("seen")}</span>}
              </Link>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
