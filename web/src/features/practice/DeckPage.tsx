/* #/practice/DECK: a sitting of one set of cards ("all", "level-N", "symbols", "colors", …). */
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { getCourse, type Deck } from "@/engine/data"
import { allowedIds, buildQueue, shuffle } from "@/engine/srs"
import { getState } from "@/engine/store"
import { useI18n } from "@/lib/i18n"
import { Link, useRoute } from "@/lib/router"
import { routeTitle } from "@/lib/titles"
import { count } from "@/lib/plural"
import { SessionView } from "@/features/session/SessionView"
import { EmptyScreen } from "./EmptyScreen"
import { anywayPool, fromNow, nextReviewAt, studyPool, useBatches } from "./queues"

export function DeckPage({ deckId }: { deckId: string }) {
  const route = useRoute()
  const deck = getCourse().deckById[deckId]
  // "Practice anyway" from the hub, when there really is nothing to review.
  const [anyway] = useState(() => route.query.has("anyway") && !buildQueue(deck).length && !!allowedIds(deck).length)
  if (anyway) return <Anyway deck={deck} />
  if (route.query.has("all")) return <Everything deck={deck} />
  return <Review key={route.query.toString()} deck={deck} mine={route.query.has("mine")} />
}

function useTitle() {
  const { lang } = useI18n()
  return routeTitle(useRoute(), lang)
}

function Anyway({ deck }: { deck: Deck }) {
  const batches = useBatches(() => anywayPool(allowedIds(deck)))
  return <SessionView {...batches} title={useTitle()} exitHref="#/practice" />
}

/** "Practice all n cards": every card, shuffled, in one sitting. */
function Everything({ deck }: { deck: Deck }) {
  const [ids] = useState(() => shuffle(allowedIds(deck)))
  return <SessionView ids={ids} title={useTitle()} exitHref="#/practice" />
}

/** mine: the review Today suggests, without the new cards of lessons still ahead. */
function Review({ deck, mine }: { deck: Deck; mine: boolean }) {
  const { lang, t, tx } = useI18n()
  const title = useTitle()
  const queue = () => buildQueue(mine ? { cards: studyPool(deck.cards) } : deck)
  const [ids] = useState(queue)
  const [everything, setEverything] = useState<string[] | null>(null)

  // The button that was used is gone.
  useEffect(() => {
    if (everything) document.getElementById("app")?.focus({ preventScroll: true })
  }, [everything])

  if (everything) return <SessionView ids={everything} title={title} exitHref="#/practice" />
  // After a sitting, offer whatever is still waiting here.
  if (ids.length) return <SessionView ids={ids} title={title} exitHref="#/practice" more={() => (getState().settings.mode === "free" ? [] : queue())} />

  const total = allowedIds(deck).length
  const next = total ? nextReviewAt(allowedIds(deck)) : null
  return (
    <EmptyScreen title={title} heading={t(total ? "All caught up!" : "No cards selected")}>
      <p className="text-balance text-muted-foreground">
        {t(total ? "You can practice these cards again at any time." : "Turn some card types back on in the settings.")}
        {next && <> {tx("The next review is due {when}.", { when: fromNow(next, lang) })}</>}
      </p>
      <div className="flex w-full flex-col gap-2 pt-2 sm:w-auto sm:flex-row">
        {total ? (
          <Button type="button" id="practice-all" className="h-12 px-6 text-base lg:h-11" onClick={() => setEverything(shuffle(allowedIds(deck)))}>
            {count(lang, total, "Practice {n} card", "Practice all {n} cards")}
          </Button>
        ) : (
          <Button asChild className="h-12 px-6 text-base lg:h-11">
            <Link to="/settings">{t("Open settings")}</Link>
          </Button>
        )}
        <Button asChild variant="outline" className="h-12 px-6 text-base lg:h-11">
          <Link to="/practice">{t("Back to review")}</Link>
        </Button>
      </div>
    </EmptyScreen>
  )
}
