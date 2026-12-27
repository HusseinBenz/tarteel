/* The color key and the search have no address, yet Back (and Android's) must close them. While
 * one is open there is an extra history entry for the same address. Closing removes it; going
 * somewhere from inside replaces it (navigate() in router.tsx). */
import { useEffect, useRef } from "react"

const MARK = "tarteelOverlay"
export const onOverlayEntry = () => !!(history.state as Record<string, unknown> | null)?.[MARK]
/** Our own history.back() has not arrived yet. */
let leaving = false

export function useBackToClose(open: boolean, close: () => void): void {
  const latest = useRef(close)
  latest.current = close
  // A reload with one open leaves the extra entry behind.
  useEffect(() => {
    if (onOverlayEntry()) history.back()
  }, [])
  useEffect(() => {
    if (!open) return
    let entered = false
    const enter = () => {
      if (!onOverlayEntry()) history.pushState({ ...history.state, [MARK]: true }, "")
      entered = true
    }
    const pop = () => {
      if (entered && !onOverlayEntry()) latest.current()
    }
    if (leaving) window.addEventListener("popstate", enter, { once: true })
    else enter()
    window.addEventListener("popstate", pop)
    return () => {
      window.removeEventListener("popstate", enter)
      window.removeEventListener("popstate", pop)
      if (entered && onOverlayEntry()) {
        leaving = true
        window.addEventListener("popstate", () => (leaving = false), { once: true })
        history.back()
      }
    }
  }, [open])
}
