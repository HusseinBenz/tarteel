/* The marks of the Mushaf, and the sheet of one sign: #/reference/signs/ID. */
import { useState } from "react"
import { Verse } from "@/components/tajweed"
import { getCourse } from "@/engine/data"
import { getAudio } from "@/lib/audio"
import { useI18n } from "@/lib/i18n"
import { Rich } from "@/lib/rich"
import { RefSheet, SheetVerse } from "./RefSheet"
import { closeSheet } from "./sheet-history"
import { sheetLink } from "./sheet-link"

const LIST = "/reference/signs"

export function SignsGrid({ ids }: { ids: ReadonlySet<string> }) {
  const { lang } = useI18n()
  const { D } = getCourse(lang)
  return (
    <div className="space-y-8">
      {D.symbols.map((group) => {
        const shown = group.items.filter((i) => ids.has(i.id))
        if (!shown.length) return null
        return (
          <section key={group.id} aria-labelledby={"ref-signs-" + group.id}>
            <h2 id={"ref-signs-" + group.id} className="text-base font-semibold">
              {group.title}
            </h2>
            <p className="mb-3 text-sm text-muted-foreground">
              <Rich>{group.blurb}</Rich>
            </p>
            <ul className="grid grid-cols-2 gap-2 min-[360px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-6">
              {shown.map((sign) => (
                <li key={sign.id} className="flex">
                  <a
                    {...sheetLink(LIST + "/" + sign.id, LIST)}
                    data-sym={sign.id}
                    aria-haspopup="dialog"
                    className="flex w-full flex-col items-center gap-1 rounded-xl border px-2 pt-1 pb-3 text-center hover:bg-accent"
                  >
                    <span className="flex h-20 items-center font-quran text-6xl leading-none" lang="ar" dir="rtl" aria-hidden="true">
                      {sign.glyph}
                    </span>
                    <span className="text-xs leading-5 sm:text-sm">
                      <Rich>{sign.name}</Rich>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

export function SignSheet({ signId }: { signId: string | undefined }) {
  const { lang } = useI18n()
  const { D, symById } = getCourse(lang)
  // Keep the last sign on screen while the sheet slides away.
  const [shown, setShown] = useState(signId)
  if (signId && signId !== shown) setShown(signId)
  const sign = shown ? symById[shown] : null
  const frag = sign?.f ? D.frags[sign.f] : null
  return (
    <RefSheet
      open={!!signId}
      onOpenChange={(open) => {
        if (open) return
        getAudio().stop()
        closeSheet(LIST)
      }}
      title={sign?.name}
      description={
        sign && sign.arabic !== sign.name ? (
          <span className="font-quran text-lg" lang="ar" dir="rtl">
            {sign.arabic}
          </span>
        ) : undefined
      }
      fallbackFocus={() => document.querySelector<HTMLElement>('[data-sym="' + shown + '"]')}
    >
      {sign && (
        <div key={sign.id} className="sym-detail space-y-4">
          <p className="big-sign rounded-xl bg-muted text-[5rem] leading-[1.5]" lang="ar" aria-hidden="true">
            {sign.glyph}
          </p>
          <div className="space-y-2">
            <p>
              <Rich>{sign.meaning}</Rich>
            </p>
            <p className="font-semibold">
              <Rich>{sign.action}</Rich>
            </p>
          </div>
          {frag && (
            <SheetVerse>
              <Verse frag={frag} play gloss />
            </SheetVerse>
          )}
          {frag && sign.note && (
            <p className="text-sm text-muted-foreground">
              <Rich>{sign.note}</Rich>
            </p>
          )}
        </div>
      )}
    </RefSheet>
  )
}
