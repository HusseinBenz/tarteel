import { useSyncExternalStore } from "react"
import { getToast, subscribeToast } from "@/lib/toast"

export function Toaster() {
  const message = useSyncExternalStore(subscribeToast, getToast)
  if (!message) return null
  return (
    <div role="status" className="toast fixed inset-x-4 bottom-24 z-[60] mx-auto w-fit max-w-full rounded-lg bg-primary px-4 py-2.5 text-center text-sm text-primary-foreground shadow-lg lg:bottom-6">
      {message}
    </div>
  )
}
