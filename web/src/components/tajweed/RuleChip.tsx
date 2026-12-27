import { getCourse } from "@/engine/data"
import { useI18n } from "@/lib/i18n"
import { Link } from "@/lib/router"
import { cn } from "@/lib/utils"

/** A rule's color and name, linking to its lesson. id: a legend id such as "iqlab". */
export function RuleChip({ id, className }: { id: string; className?: string }) {
  const { lang } = useI18n()
  const rule = getCourse(lang).legend[id]
  if (!rule) return null
  return (
    <Link to={"/lesson/" + rule.lesson} className={cn("chip inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm hover:bg-accent lg:min-h-8", className)}>
      <span className={"size-3 shrink-0 rounded-full bg-" + id} aria-hidden="true" />
      {rule.name}
    </Link>
  )
}

export function RuleChips({ ids, className }: { ids: readonly string[] | null | undefined; className?: string }) {
  if (!ids?.length) return null
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {ids.map((id) => (
        <RuleChip key={id} id={id} />
      ))}
    </div>
  )
}
