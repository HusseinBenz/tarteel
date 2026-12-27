/* The sheets and the search dialog are opened by state, not by a Radix trigger, so Radix has
 * nowhere to send the focus when they close. Remember where it was. */
import { useRef } from "react"

export function useReturnFocus(fallback?: () => HTMLElement | null) {
  const from = useRef<Element | null>(null)
  const stay = useRef(false)
  return {
    /** Call when closing on the way to somewhere else: the focus is not pulled back. */
    leave: () => {
      stay.current = true
    },
    props: {
      onOpenAutoFocus: () => {
        // still the opener: Radix asks before it moves the focus
        from.current = document.activeElement
        stay.current = false
      },
      onCloseAutoFocus: (e: Event) => {
        e.preventDefault()
        if (stay.current) return
        const el = from.current instanceof HTMLElement && from.current.isConnected ? from.current : null
        // the page body or <main> is where focus rests, not what opened the sheet
        const opener = el && el !== document.body && el.id !== "app" ? el : null
        ;(opener ?? fallback?.() ?? el)?.focus()
      },
    },
  }
}
