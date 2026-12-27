/* The end of a sitting: how it went, and what to do next. */
import type { ReactNode } from "react"
import { Noor } from "@/components/tajweed"
import { Button } from "@/components/ui/button"
import type { Session } from "@/engine/session"
import { reviewsToday, streak } from "@/engine/srs"
import { useStore } from "@/engine/store"
import { useI18n } from "@/lib/i18n"
import { count } from "@/lib/plural"

export interface DoneScreenProps {
  session: Session
  exitHref: string
  onMore: () => void
  /** No "Back to review": the page around the session says where to go. */
  noBack?: boolean
  /** Instead of "Session complete"; the mascot then makes way too. */
  heading?: string
  footer?: ReactNode
}

export function DoneScreen({ session, exitHref, onMore, noBack, heading, footer }: DoneScreenProps) {
  const { lang, t } = useI18n()
  const goal = useStore().settings.goal || 20
  const figures = [
    { value: session.firstTry + "%", label: t("Right first time") },
    { value: reviewsToday() + "/" + goal, label: t("Today’s goal") },
    { value: String(streak()), label: t("Day streak") },
  ]
  return (
    <div className="done-screen mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-5 py-6 text-center">
      {!heading && <Noor size={80} />}
      <div className="space-y-1.5">
        <h2 data-focus tabIndex={-1} className="text-2xl font-semibold outline-none">
          {heading ?? t("Session complete")}
        </h2>
        <p className="text-balance text-muted-foreground">
          {count(lang, session.total, "You reviewed {n} card. Nice recitation!", "You reviewed {n} cards. Nice recitation!")}
          {session.again > 0 && <> {count(lang, session.again, "{n} miss came back for another try.", "{n} misses came back for another try.")}</>}
        </p>
      </div>
      <dl className="summary grid w-full grid-cols-3 divide-x divide-border rounded-xl border">
        {figures.map(({ value, label }) => (
          <div key={label} className="flex flex-col items-center justify-start gap-1 px-2 py-3">
            <dt className="order-last text-xs text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-semibold tabular-nums" dir="ltr">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {footer ?? (
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          {session.moreCount > 0 && (
            <Button type="button" className="h-12 text-base sm:px-8 lg:h-11" data-act="more" onClick={onMore}>
              {count(lang, session.moreCount, "Continue with {n} more", "Continue with {n} more")}
            </Button>
          )}
          {!noBack && (
            <Button asChild variant={session.moreCount ? "outline" : "default"} className="h-11 lg:h-11">
              <a href={exitHref}>{t("Back to review")}</a>
            </Button>
          )}
          <Button type="button" variant="outline" className="h-11 lg:h-11" data-act="again-session" onClick={session.restart}>
            {t("Practice again")}
          </Button>
        </div>
      )}
    </div>
  )
}
