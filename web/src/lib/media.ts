import { useCallback, useSyncExternalStore } from "react"

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (fn: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener("change", fn)
      return () => list.removeEventListener("change", fn)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}

/** The width at which the sidebar replaces the bottom tab bar. */
export const useIsDesktop = () => useMediaQuery("(min-width: 1024px)")
