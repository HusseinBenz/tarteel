/* The content of Learn and Listen, with the rule card beside it on wide screens. */
import type { ReactNode } from "react"
import { RuleCard } from "@/components/tajweed"
import type { Lesson } from "@/engine/data"
import { cn } from "@/lib/utils"

/** Without a card (phones, or a lesson with no facts) the content is one centered column. */
export function LessonColumns({ lesson, aside, children }: { lesson: Lesson; aside: boolean; children: ReactNode }) {
  return (
    <div className={cn("w-full", aside ? "grid grid-cols-[minmax(0,1fr)_20rem] items-start gap-10" : "mx-auto max-w-[44rem]")}>
      <div className="min-w-0 pb-8">{children}</div>
      {aside && (
        <aside className="sticky top-20 mt-1 max-h-[calc(100dvh-10rem)] overflow-y-auto">
          <RuleCard lesson={lesson} />
        </aside>
      )}
    </div>
  )
}
