/* "Save audio for offline use": every clip is fetched once and the service worker keeps it.
 * The download carries on if the learner leaves Settings. */
import { useSyncExternalStore } from "react"
import { getCourse } from "@/engine/data"

const KEY = "tarteel.offline"
export type Offline = { state: "idle" | "saving" | "done" | "failed"; percent: number }

function stored(): boolean {
  try {
    return localStorage.getItem(KEY) === "1"
  } catch {
    return false
  }
}

let current: Offline | null = null
const listeners = new Set<() => void>()
const get = () => (current ??= { state: stored() ? "done" : "idle", percent: 0 })
function set(next: Offline) {
  current = next
  listeners.forEach((fn) => fn())
}

export async function saveOffline(): Promise<void> {
  if (get().state === "saving") return
  set({ state: "saving", percent: 0 })
  const urls = Object.values(getCourse().D.frags).map((f) => f.audio)
  let failed = 0
  // A few at a time keeps the page responsive.
  for (let i = 0; i < urls.length; i += 6) {
    await Promise.all(
      urls.slice(i, i + 6).map((url) =>
        fetch(url)
          .then((r) => {
            if (!r.ok) failed++
            return r.blob()
          })
          .catch(() => {
            failed++
          }),
      ),
    )
    set({ state: "saving", percent: Math.round((100 * Math.min(urls.length, i + 6)) / urls.length) })
  }
  if (!failed) {
    try {
      localStorage.setItem(KEY, "1")
    } catch {
      /* optional storage */
    }
  }
  set({ state: failed ? "failed" : "done", percent: 100 })
}

export function useOffline(): Offline {
  return useSyncExternalStore((fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, get)
}

const controlled = () => "caches" in window && !!navigator.serviceWorker?.controller
/** True once a service worker controls the page (it may take over after the page has loaded). */
export function useOfflineAvailable(): boolean {
  return useSyncExternalStore((fn) => {
    navigator.serviceWorker?.addEventListener("controllerchange", fn)
    return () => navigator.serviceWorker?.removeEventListener("controllerchange", fn)
  }, controlled)
}
