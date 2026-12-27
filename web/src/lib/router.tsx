/* Hash routes (so the site also works from file://). See docs/REDESIGN.md, "Routes". */
import { useSyncExternalStore, type ComponentProps } from "react"
import { getCourse, type CardType, type Step } from "@/engine/data"
import { getAudio } from "./audio"
import { onOverlayEntry } from "./overlay"

export type ReferenceTab = "rules" | "signs" | "colors"
export type Section = "today" | "learn" | "practice" | "reference"

export type Route =
  | { name: "today" }
  | { name: "learn"; level?: number }
  | { name: "lesson"; id: string; step: Step }
  | { name: "practice" }
  | { name: "deck"; deckId: string }
  | { name: "drill"; type: CardType }
  | { name: "reference"; tab: ReferenceTab; signId?: string }
  | { name: "settings" }
  | { name: "about" }

export type RouteInfo = Route & {
  /** The path after "#", without the query. */
  path: string
  /** From "#/path?key=value". */
  query: URLSearchParams
  layout: "browse" | "focus"
  /** Which of the four destinations is current. */
  section: Section | null
  /** The page component keeps its state while this stays the same. */
  viewKey: string
}

/** Where a "#..." address leads: a route, or the address it now lives at. */
export function parseRoute(hash: string): { route: Route } | { redirect: string } {
  const [path, query] = hash.replace(/^#\/?/, "").split("?")
  const [a = "", b, c] = path.split("/").map((part) => {
    try {
      return decodeURIComponent(part)
    } catch {
      return part
    }
  })
  const to = (target: string) => ({ redirect: target + (query ? "?" + query : "") })
  const { D, lessonOrder, deckById, symById } = getCourse()
  const own = <T,>(map: Record<string, T>, key: string) => Object.prototype.hasOwnProperty.call(map, key)
  const isLevel = (n: string) => D.levels.some((l) => String(l.level) === n)

  switch (a) {
    case "":
      return { route: { name: "today" } }
    case "path":
      return to("/learn")
    case "level":
      return to(b && isLevel(b) ? "/learn/" + b : "/learn")
    case "learn":
      if (!b) return { route: { name: "learn" } }
      return isLevel(b) ? { route: { name: "learn", level: Number(b) } } : to("/learn")
    case "lesson":
      if (!b || !lessonOrder.includes(b)) return to("/learn")
      return { route: { name: "lesson", id: b, step: c === "see" || c === "try" ? c : "learn" } }
    case "practice":
      if (!b) return { route: { name: "practice" } }
      if (b === "drill") {
        return c === "r" || c === "i" || c === "c" || c === "s" || c === "k" ? { route: { name: "drill", type: c } } : to("/practice")
      }
      return own(deckById, b) ? { route: { name: "deck", deckId: b } } : to("/practice")
    case "symbols":
      return to(b ? "/reference/signs/" + b : "/reference/signs")
    case "colors":
      return to("/reference/colors")
    case "reference":
      if (!b) return { route: { name: "reference", tab: "rules" } }
      if (b === "rules" || b === "colors") return { route: { name: "reference", tab: b } }
      if (b === "signs") {
        if (c && !own(symById, c)) return to("/reference/signs")
        return { route: { name: "reference", tab: "signs", signId: c } }
      }
      return to("/reference")
    case "settings":
      return { route: { name: "settings" } }
    case "about":
      return { route: { name: "about" } }
    default:
      return to("/")
  }
}

function describe(route: Route, hash: string): RouteInfo {
  const [path, query] = hash.replace(/^#/, "").split("?")
  const section: Section | null =
    route.name === "today"
      ? "today"
      : route.name === "learn" || route.name === "lesson"
        ? "learn"
        : route.name === "practice" || route.name === "deck" || route.name === "drill"
          ? "practice"
          : route.name === "reference"
            ? "reference"
            : null
  const layout = route.name === "lesson" || route.name === "deck" || route.name === "drill" ? "focus" : "browse"
  const viewKey =
    route.name === "lesson" ? "lesson:" + route.id : route.name === "deck" ? "deck:" + route.deckId : route.name === "drill" ? "drill:" + route.type : route.name
  return { ...route, path: path || "/", query: new URLSearchParams(query), layout, section, viewKey }
}

/** A change of this scrolls the page back to the top. */
function scrollKey(r: RouteInfo): string {
  return r.name === "lesson" ? r.viewKey + ":" + r.step : r.name === "reference" ? "reference:" + r.tab : r.viewKey
}

let current: RouteInfo | null = null
const listeners = new Set<() => void>()

function read(): boolean {
  let result = parseRoute(location.hash)
  if ("redirect" in result) {
    // replace(), so Back leads to where the learner came from, not into the redirect again.
    location.replace("#" + result.redirect)
    result = parseRoute("#" + result.redirect)
    if ("redirect" in result) return false
  }
  const next = describe(result.route, location.hash || "#/")
  if (current && current.path === next.path && current.query.toString() === next.query.toString()) return false
  if (current) {
    getAudio().stop()
    // Before React renders, so a page may scroll somewhere itself in an effect.
    if (scrollKey(current) !== scrollKey(next)) window.scrollTo(0, 0)
  }
  current = next
  return true
}

function onHashChange() {
  if (read()) listeners.forEach((fn) => fn())
}

/** Call once, before the first render. */
export function startRouter(): void {
  current = null
  read()
  window.addEventListener("hashchange", onHashChange)
}

const getRoute = () => current as RouteInfo
function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function useRoute(): RouteInfo {
  return useSyncExternalStore(subscribe, getRoute, getRoute)
}

/** navigate("/lesson/iqlab"). replace: without a new history entry. */
export function navigate(to: string, opts: { replace?: boolean } = {}): void {
  // From the color key or the search: their history entry makes way for where this leads.
  // Already there: closing them removes the entry.
  const overlay = onOverlayEntry()
  if (overlay && (location.hash.replace(/^#/, "") || "/") === to) return
  if (opts.replace || overlay) location.replace("#" + to)
  else location.hash = to
}

/** <Link to="/learn/2">. An ordinary anchor, so it composes with <Button asChild>. */
export function Link({ to, ...props }: { to: string } & Omit<ComponentProps<"a">, "href">) {
  return <a href={"#" + to} {...props} />
}
