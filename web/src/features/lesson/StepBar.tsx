/* Back / Continue, at the bottom of Learn and Listen. */
import { ArrowLeft, ArrowRight } from "lucide-react"
import { BottomBar } from "@/components/layout/FocusShell"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface Target {
  href: string
  label: string
}

export function StepBar({ back, next, aside }: { back?: Target; next: Target; aside: boolean }) {
  return (
    <BottomBar>
      {/* the same columns as the page, so the buttons line up with the content */}
      <div className={cn("w-full", aside ? "grid grid-cols-[minmax(0,1fr)_20rem] gap-10" : "mx-auto max-w-[44rem]")}>
        <div className="flex items-center justify-between gap-3">
          {back && (
            <Button asChild variant="outline" className="h-12 shrink-0 short:h-11">
              <a href={back.href}>
                <ArrowLeft className="rtl:rotate-180" aria-hidden="true" />
                {/* on the narrowest phones the arrow is enough, so that "Continue" stays whole */}
                <span className="max-[359px]:sr-only">{back.label}</span>
              </a>
            </Button>
          )}
          <Button asChild className="ms-auto h-12 min-w-0 flex-1 px-6 sm:flex-none short:h-11">
            <a href={next.href}>
              <span className="truncate">{next.label}</span>
              <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </div>
    </BottomBar>
  )
}
