/* The color key, beside whatever the learner is doing. It holds no audio, so opening and closing
 * it leaves the card or lesson underneath as it was. */
import { ColorKeyList } from "@/components/tajweed"
import { useI18n } from "@/lib/i18n"
import { RefSheet } from "./RefSheet"

export const COLOR_NOTE = "Tap a color to open its lesson. Longer madd means a deeper blue. Grays are quiet or hidden letters."

export function ColorKeySheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useI18n()
  return (
    <RefSheet open={open} onOpenChange={onOpenChange} title={t("Tajweed color key")} description={t(COLOR_NOTE)}>
      <ColorKeyList onNavigate={() => onOpenChange(false)} />
    </RefSheet>
  )
}
