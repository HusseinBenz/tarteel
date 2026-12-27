/* The title of each route, in the current language. */
import { getCourse, type CardType, type Lang } from "@/engine/data"
import { translate } from "./i18n"
import type { RouteInfo } from "./router"

/** The five skill drills (English keys; translate them with t). */
export const DRILL_NAMES: Record<CardType, string> = {
  r: "Recite",
  i: "Tell rules apart",
  c: "Know the rules",
  s: "Read the signs",
  k: "Know the colors",
}

const PAGES = { today: "Today", learn: "Learn", practice: "Practice", reference: "Reference", settings: "Settings", about: "About" } as const

export function routeTitle(route: RouteInfo, lang: Lang): string {
  const { D, deckById } = getCourse(lang)
  switch (route.name) {
    case "lesson":
      return D.lessons[route.id].title
    case "deck":
      return route.deckId === "all" ? translate("Review") : deckById[route.deckId].title
    case "drill":
      return translate(DRILL_NAMES[route.type])
    default:
      return translate(PAGES[route.name])
  }
}
