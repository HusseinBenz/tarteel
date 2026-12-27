/* A sheet with its own address (a sign, a rule). Opened from its list, closing it goes Back, so
 * Back never reopens it; opened by a link from elsewhere, closing it replaces it with the list. */
import { navigate } from "@/lib/router"

const MARK = "tarteelSheet"
let closing = false

const onSheet = () => !!(history.state as Record<string, unknown> | null)?.[MARK]

/** to: the sheet's address; list: the page under it. */
export function openSheet(to: string, list: string): void {
  const here = location.hash.replace(/^#/, "")
  if (here === to) return
  const fromSheet = onSheet()
  const fromList = here === list || (list === "/reference/rules" && here === "/reference")
  // location.hash and location.replace are applied at once; the event follows.
  if (fromSheet || fromList) {
    window.addEventListener("hashchange", () => history.replaceState({ [MARK]: true }, ""), { once: true })
  }
  navigate(to, { replace: fromSheet })
}

export function closeSheet(list: string): void {
  if (closing) return
  if (!onSheet()) return navigate(list, { replace: true })
  closing = true
  window.addEventListener("hashchange", () => (closing = false), { once: true })
  history.back()
}
