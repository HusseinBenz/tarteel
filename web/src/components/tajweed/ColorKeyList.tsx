import { getCourse } from "@/engine/data"
import { useI18n } from "@/lib/i18n"
import { Link, navigate } from "@/lib/router"
import { cn } from "@/lib/utils"

/** Every tajweed color: swatch, names, what to do. Each row opens its lesson. ids: only these. */
export function ColorKeyList({ ids, onNavigate, className }: { ids?: ReadonlySet<string>; onNavigate?: () => void; className?: string }) {
  const { lang } = useI18n()
  const { D } = getCourse(lang)
  return (
    <ul className={cn("color-list divide-y rounded-xl border", className)}>
      {D.legend.filter((rule) => !ids || ids.has(rule.id)).map((rule) => (
        <li key={rule.id}>
          <Link
            to={"/lesson/" + rule.lesson}
            // In the color key: go first (that uses up the sheet's history entry), then close it.
            onClick={
              onNavigate &&
              ((e) => {
                if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                e.preventDefault()
                navigate("/lesson/" + rule.lesson)
                onNavigate()
              })
            }
            className="color-row flex items-center gap-3 px-3 py-2.5 hover:bg-accent">
            <span className={"sw grid size-11 shrink-0 place-items-center rounded-md font-quran text-2xl leading-none text-[var(--on-swatch)] bg-" + rule.id} lang="ar">
              {rule.sample}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">
                {rule.name}
                {/* the margin sits outside: inside, "start" would follow the Arabic direction */}
                {lang !== "ar" && (
                  <span className="ms-2 text-muted-foreground">
                    <span className="ar-inline" lang="ar">
                      {rule.arabic}
                    </span>
                  </span>
                )}
              </span>
              <span className="block text-xs text-muted-foreground">{rule.short}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
