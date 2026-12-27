/* The building blocks of Settings. Every choice is a button with aria-pressed. */
import type { ReactNode } from "react"
import { Check } from "lucide-react"
import { Toggle } from "@/components/ui/toggle"
import { cn } from "@/lib/utils"

export function Section({ id, title, hint, children }: { id: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={"set-" + id} className="grid gap-4 border-b py-6 last:border-b-0 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-8">
      <div>
        <h2 id={"set-" + id} className="text-base font-semibold">
          {title}
        </h2>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      </div>
      <div className="min-w-0 space-y-5">{children}</div>
    </section>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="space-y-2">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

/** A row of choices of which one is on. */
export function Segments({ children }: { children: ReactNode }) {
  return <div className="flex w-full flex-wrap gap-1 rounded-lg bg-muted p-1 sm:w-fit">{children}</div>
}

type Data = Record<`data-${string}`, string>
type ChoiceProps = { on: boolean; pick: () => void; children: ReactNode; className?: string; lang?: string; dir?: "ltr" | "rtl"; data?: Data }

export function Segment({ on, pick, children, className, data, ...props }: ChoiceProps) {
  return (
    <Toggle
      pressed={on}
      onPressedChange={pick}
      className={cn(
        "toggle h-11 flex-auto px-4 text-foreground sm:flex-none sm:min-w-20 lg:h-9",
        "hover:bg-background hover:text-foreground data-[state=on]:bg-foreground data-[state=on]:text-background data-[state=on]:hover:bg-foreground data-[state=on]:hover:text-background",
        className,
      )}
      {...props}
      {...data}
    >
      {children}
    </Toggle>
  )
}

/** An on/off row. mark "check": one of several; "switch": a single setting. */
export function Row({ on, pick, title, hint, mark, data }: { on: boolean; pick: () => void; title: string; hint: string; mark: "check" | "switch"; data?: Data }) {
  return (
    <Toggle
      pressed={on}
      onPressedChange={pick}
      className="toggle group h-auto min-h-14 w-full justify-start gap-3 rounded-none px-4 py-2.5 text-start whitespace-normal text-foreground outline-offset-[-2px]! hover:bg-accent hover:text-foreground data-[state=on]:bg-transparent data-[state=on]:text-foreground data-[state=on]:hover:bg-accent"
      {...data}
    >
      {mark === "check" && (
        <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-[5px] border border-foreground/40 group-data-[state=on]:border-foreground group-data-[state=on]:bg-foreground group-data-[state=on]:text-background">
          <Check className="size-3.5 opacity-0 group-data-[state=on]:opacity-100" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-sm font-normal text-muted-foreground">{hint}</span>
      </span>
      {mark === "switch" && (
        <span aria-hidden="true" className="relative h-6 w-10 shrink-0 rounded-full bg-foreground/45 group-data-[state=on]:bg-foreground">
          <span className="absolute start-0.5 top-0.5 size-5 rounded-full bg-background transition-[inset-inline-start] group-data-[state=on]:start-[1.125rem]" />
        </span>
      )}
    </Toggle>
  )
}
