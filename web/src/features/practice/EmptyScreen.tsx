/* A practice route with no card to serve: why, and what to do instead. */
import type { ReactNode } from "react"
import { FocusShell } from "@/components/layout/FocusShell"
import { Noor } from "@/components/tajweed"

export function EmptyScreen({ title, heading, children }: { title: string; heading: string; children: ReactNode }) {
  return (
    <FocusShell exitHref="#/practice" title={title}>
      <div className="done-screen mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 pt-6 pb-16 text-center">
        <Noor size={80} />
        <h2 className="text-2xl font-semibold text-balance">{heading}</h2>
        {children}
      </div>
    </FocusShell>
  )
}
