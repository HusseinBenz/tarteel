/* "What was iqlab again?": rules, signs and colors in tabs, with one filter for all three.
 * The tab is part of the address. */
import { useMemo, useRef, useState } from "react"
import { Search, X } from "lucide-react"
import { ColorKeyList } from "@/components/tajweed"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getCourse } from "@/engine/data"
import { colorEntry, lessonEntry, score, signEntry, type Entry } from "@/features/search/match"
import { useI18n } from "@/lib/i18n"
import { Link, navigate, useRoute, type ReferenceTab } from "@/lib/router"
import { COLOR_NOTE } from "./ColorKeySheet"
import { RuleSheet, RulesList } from "./RulesTab"
import { SignSheet, SignsGrid } from "./SignsTab"

const TABS: { id: ReferenceTab; label: string }[] = [
  { id: "rules", label: "Rules" },
  { id: "signs", label: "Signs" },
  { id: "colors", label: "Colors" },
]

/** The ids of each tab that the filter keeps. */
function useMatches(query: string): Record<ReferenceTab, Set<string>> {
  return useMemo(() => {
    const { D } = getCourse()
    const all = !query.trim()
    const keep = (ids: string[], entry: (id: string) => Entry) => new Set(all ? ids : ids.filter((id) => score(query, entry(id)) > 0))
    return {
      rules: keep(
        D.levels.filter((l) => l.level <= 6).flatMap((l) => l.lessons),
        lessonEntry,
      ),
      signs: keep(
        D.symbols.flatMap((g) => g.items.map((i) => i.id)),
        signEntry,
      ),
      colors: keep(
        D.legend.map((r) => r.id),
        colorEntry,
      ),
    }
  }, [query])
}

function Panel({ tab, query, matches }: { tab: ReferenceTab; query: string; matches: Record<ReferenceTab, Set<string>> }) {
  const { t, tx } = useI18n()
  const empty = !matches[tab].size
  const elsewhere = TABS.filter((other) => other.id !== tab && matches[other.id].size)

  if (empty)
    return (
      <div className="ref-empty rounded-xl border border-dashed px-4 py-8 text-center">
        <p className="font-medium">
          {elsewhere.length ? tx("Nothing in {tab} matches “{q}”.", { tab: t(TABS.find((x) => x.id === tab)!.label), q: query.trim() }) : tx("Nothing matches “{q}”.", { q: query.trim() })}
        </p>
        {elsewhere.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {elsewhere.map((other) => (
              <Button asChild key={other.id} variant="outline">
                <a
                  href={"#/reference/" + other.id}
                  onClick={(e) => {
                    e.preventDefault()
                    navigate("/reference/" + other.id, { replace: true })
                  }}
                >
                  {tx("{n} in {tab}", { n: matches[other.id].size, tab: t(other.label) })}
                </a>
              </Button>
            ))}
          </div>
        )}
      </div>
    )

  if (tab === "rules") return <RulesList ids={matches.rules} />

  const practice = (
    <Button asChild variant="outline" className="shrink-0 self-start">
      <Link to={tab === "signs" ? "/practice/symbols" : "/practice/colors"}>{t(tab === "signs" ? "Practice the signs" : "Practice the colors")}</Link>
    </Button>
  )
  return (
    <div className={tab === "colors" ? "max-w-2xl space-y-4" : "space-y-6"}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <p className="text-sm text-muted-foreground">{t(tab === "signs" ? "Every small mark has a job. Tap a sign to see its name, what it means and an example from the Quran." : COLOR_NOTE)}</p>
        {practice}
      </div>
      {tab === "signs" ? <SignsGrid ids={matches.signs} /> : <ColorKeyList ids={matches.colors} />}
    </div>
  )
}

export function ReferencePage({ tab, signId }: { tab: ReferenceTab; signId?: string }) {
  const { t, tx } = useI18n()
  const route = useRoute()
  const [query, setQuery] = useState("")
  const matches = useMatches(query)
  const input = useRef<HTMLInputElement>(null)
  const filtering = !!query.trim()
  return (
    <>
      <Tabs value={tab} onValueChange={(v) => navigate("/reference/" + v, { replace: true })} className="gap-0">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="w-full sm:w-auto">
            {TABS.map(({ id, label }) => (
              <TabsTrigger key={id} value={id} className="sm:min-w-28">
                {t(label)}
                {filtering && (
                  <span className="min-w-5 rounded-full bg-foreground/10 px-1.5 text-xs tabular-nums text-foreground" aria-label={tx("{n} results", { n: matches[id].size })}>
                    {matches[id].size}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="relative sm:w-80" role="search">
            <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground" aria-hidden="true" />
            <Input
              ref={input}
              type="search"
              id="reference-filter"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("Name in English or Arabic")}
              aria-label={t("Filter rules, signs and colors")}
              autoComplete="off"
              spellCheck={false}
              className="h-11 ps-9 pe-11 lg:h-10 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute inset-y-0 end-0 my-auto size-11 lg:size-10"
                aria-label={t("Clear filter")}
                onClick={() => {
                  setQuery("")
                  input.current?.focus()
                }}
              >
                <X aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {filtering ? tx("{n} results", { n: matches[tab].size }) : ""}
        </p>
        {TABS.map(({ id }) => (
          <TabsContent key={id} value={id} className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring focus-visible:outline-solid">
            <Panel tab={id} query={query} matches={matches} />
          </TabsContent>
        ))}
      </Tabs>
      <RuleSheet ruleId={tab === "rules" ? route.query.get("rule") : null} />
      <SignSheet signId={signId} />
    </>
  )
}
