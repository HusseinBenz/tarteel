/* #/practice/drill/T: one skill, from the learner's lessons or the whole course (?scope=). */
import type { CardType } from "@/engine/data"
import { lessonsDone } from "@/engine/progress"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { Link, useRoute } from "@/lib/router"
import { routeTitle } from "@/lib/titles"
import { SessionView } from "@/features/session/SessionView"
import { EmptyScreen } from "./EmptyScreen"
import { drillQueue, isScoped, useBatches, type Scope } from "./queues"

export function DrillPage({ type }: { type: CardType }) {
  const asked = useRoute().query.get("scope")
  const scope: Scope = asked === "all" || asked === "mine" ? asked : lessonsDone() ? "mine" : "all"
  return <Drill key={type + (asked ?? "")} type={type} scope={scope} />
}

function Drill({ type, scope }: { type: CardType; scope: Scope }) {
  const { lang, t } = useI18n()
  const title = routeTitle(useRoute(), lang)
  const batches = useBatches(() => drillQueue(type, scope))

  if (batches.ids.length) return <SessionView {...batches} title={title} exitHref="#/practice" />

  const mine = scope === "mine" && isScoped(type)
  return (
    <EmptyScreen title={title} heading={t(mine ? "No cards from your lessons yet" : "No cards")}>
      {mine && <p className="text-balance text-muted-foreground">{t("None of your finished lessons has cards for this skill. Finish a lesson that has some, or practice with the whole course.")}</p>}
      <div className="flex w-full flex-col gap-2 pt-2 sm:w-auto sm:flex-row">
        {mine && (
          <Button asChild className="h-12 px-6 text-base lg:h-11">
            <Link to={`/practice/drill/${type}?scope=all`}>{t("Practice the whole course")}</Link>
          </Button>
        )}
        <Button asChild variant="outline" className="h-12 px-6 text-base lg:h-11">
          <Link to="/learn">{t("Go to the course")}</Link>
        </Button>
      </div>
    </EmptyScreen>
  )
}
