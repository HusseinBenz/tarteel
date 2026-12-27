/* One short message at a time, shown by <Toaster> as .toast[role=status]. */
import { translate } from "./i18n"

let message: string | null = null
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((fn) => fn())

/** Pass the English string; it is translated here. */
export function toast(text: string): void {
  message = translate(text)
  clearTimeout(timer)
  timer = setTimeout(() => {
    message = null
    emit()
  }, 3200)
  emit()
}
export const getToast = () => message
export function subscribeToast(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
