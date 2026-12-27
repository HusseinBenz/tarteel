/* "What do I do now?" New visitors get a way in; returning learners get today's plan. */
import { isReturning } from "@/engine/progress"
import { reviewsToday, state } from "@/engine/srs"
import { useStore } from "@/engine/store"
import { GoalPanel } from "./GoalPanel"
import { LevelStrip } from "./LevelStrip"
import { NewVisitor } from "./NewVisitor"
import { PlanCard } from "./PlanCard"

export function TodayPage() {
  const stored = useStore()
  // Graded cards count too: a first card missed is still something to come back to.
  const returning = isReturning() || reviewsToday() > 0 || Object.keys(stored.cards).some((id) => state(id) === "due")
  if (!returning) return <NewVisitor />
  return (
    <div className="space-y-8">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start">
        <PlanCard />
        <GoalPanel />
      </div>
      <LevelStrip />
    </div>
  )
}
