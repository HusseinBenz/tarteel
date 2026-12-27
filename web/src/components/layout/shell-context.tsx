import { createContext, useContext, useLayoutEffect } from "react"

export interface ShellUI {
  openSearch: () => void
  openColors: () => void
}
export const ShellUIContext = createContext<ShellUI | null>(null)

/** Open the search dialog or the color key sheet from anywhere. */
export function useShellUI(): ShellUI {
  const ui = useContext(ShellUIContext)
  if (!ui) throw new Error("useShellUI needs the App shell")
  return ui
}

export const HideTitleContext = createContext<(hidden: boolean) => void>(() => {})

/** Browse pages: the shell renders the page's h1. A page that shows its own h1 hides the shell's. */
export function useHideTitle(hidden = true): void {
  const set = useContext(HideTitleContext)
  useLayoutEffect(() => {
    set(hidden)
    return () => set(false)
  }, [hidden, set])
}
