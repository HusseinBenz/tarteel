/* A side sheet on wide screens, a bottom sheet on phones (within thumb reach). */
import type { ReactNode } from "react"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useMediaQuery } from "@/lib/media"
import { cn } from "@/lib/utils"
import { useReturnFocus } from "./use-return-focus"

/** A sheet is narrow even on a wide screen: smaller Quran text there, by CSS so nothing remounts
 *  (that would drop the word highlighting of a clip that is playing). */
export function SheetVerse({ children }: { children: ReactNode }) {
  return <div className="sm:[&_.ar]:text-[2rem]">{children}</div>
}

export interface RefSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  footer?: ReactNode
  /** Where the focus goes if what opened the sheet is gone (a sheet opened by its address). */
  fallbackFocus?: () => HTMLElement | null
  children: ReactNode
}

export function RefSheet({ open, onOpenChange, title, description, footer, fallbackFocus, children }: RefSheetProps) {
  const wide = useMediaQuery("(min-width: 640px)")
  const focus = useReturnFocus(fallbackFocus)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={wide ? "right" : "bottom"}
        className={cn("gap-0 outline-none", wide ? "w-full sm:max-w-md" : "max-h-[88dvh] rounded-t-2xl")}
        {...focus.props}
        onOpenAutoFocus={(e) => {
          focus.props.onOpenAutoFocus()
          // the sheet itself, so its title is read and no button looks pre-chosen
          e.preventDefault()
          ;(e.target as HTMLElement).focus()
        }}
        {...(description ? {} : { "aria-describedby": undefined })}
      >
        <SheetHeader className="gap-1 border-b pe-16">
          <SheetTitle className="text-lg leading-7">{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain p-4", !footer && "pb-[max(1rem,env(safe-area-inset-bottom))]")}>{children}</div>
        {footer && <SheetFooter className="border-t pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</SheetFooter>}
      </SheetContent>
    </Sheet>
  )
}
