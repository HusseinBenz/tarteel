import type { MouseEvent } from "react"
import { openSheet } from "./sheet-history"

/** An ordinary anchor that opens a sheet over its list (modified clicks stay the browser's). */
export function sheetLink(to: string, list: string) {
  return {
    href: "#" + to,
    onClick: (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      openSheet(to, list)
    },
  }
}
