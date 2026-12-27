/* Every preference in one place. Each change applies at once. */
import { useRef, type ChangeEvent } from "react"
import { Download, TriangleAlert, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import type { CardType } from "@/engine/data"
import { dayKey } from "@/engine/srs"
import { exportBackup, importBackup, updateSettings, useStore } from "@/engine/store"
import { SPEEDS } from "@/lib/audio"
import { useI18n } from "@/lib/i18n"
import { DRILL_NAMES } from "@/lib/titles"
import { toast } from "@/lib/toast"
import { Field, Row, Section, Segment, Segments } from "./controls"
import { saveOffline, useOffline, useOfflineAvailable } from "./offline"

const TYPE_HINTS: Record<CardType, string> = {
  r: "Say a fragment, then compare with the reciter.",
  i: "Pick which rule the marked letters follow.",
  c: "Questions about what each rule means.",
  s: "Name a sign of the Mushaf and what it asks.",
  k: "Say which rule a color marks.",
}
const THEMES = [
  ["light", "Light"],
  ["dark", "Dark"],
  ["auto", "System"],
] as const

function download() {
  const url = URL.createObjectURL(new Blob([exportBackup()], { type: "application/json" }))
  const a = document.createElement("a")
  a.href = url
  a.download = "tarteel-backup-" + dayKey() + ".json"
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function read(e: ChangeEvent<HTMLInputElement>) {
  const file = e.target.files?.[0]
  e.target.value = "" // so the same file can be chosen again
  if (!file) return
  void file.text().then(
    (json) => toast(importBackup(json) ? "Backup imported" : "That file is not a Tarteel backup"),
    () => toast("That file is not a Tarteel backup"),
  )
}

function OfflineSection() {
  const { t, tx } = useI18n()
  const { state, percent } = useOffline()
  const saving = state === "saving"
  return (
    <Section id="offline" title={t("Offline audio")} hint={t("Save every recitation clip on this device, so the whole course works without a connection.")}>
      <div className="space-y-3">
        <Button type="button" variant="outline" id="offline-save" className="h-11 lg:h-9" disabled={saving} onClick={() => void saveOffline()}>
          {t("Save audio for offline use")}
        </Button>
        {saving && <Progress value={percent} className="h-1.5 max-w-sm" aria-label={t("Save audio for offline use")} />}
        <p id="offline-status" role="status" className="text-sm text-muted-foreground empty:hidden">
          {saving
            ? tx("Saving… {n}%", { n: percent })
            : state === "done"
              ? t("All audio is saved on this device.")
              : state === "failed"
                ? t("Some clips could not be saved. Check your connection and try again.")
                : ""}
        </p>
      </div>
    </Section>
  )
}

export function SettingsPage() {
  const { lang, setLang, canSwitch, t } = useI18n()
  const s = useStore().settings
  const file = useRef<HTMLInputElement>(null)
  const offline = useOfflineAvailable()
  const types = Object.keys(DRILL_NAMES) as CardType[]
  const none = !types.some((k) => s.types[k])
  return (
    <div className="mx-auto -my-4 max-w-3xl lg:-my-6">
      {canSwitch && (
        <Section id="language" title={t("Language")}>
          <div role="group" aria-label={t("Language")}>
            <Segments>
              <Segment on={lang === "en"} pick={() => setLang("en")} lang="en" dir="ltr" data={{ "data-lang": "en" }}>
                English
              </Segment>
              <Segment on={lang === "ar"} pick={() => setLang("ar")} lang="ar" dir="rtl" data={{ "data-lang": "ar" }}>
                العربية
              </Segment>
            </Segments>
          </div>
        </Section>
      )}

      <Section id="appearance" title={t("Appearance")} hint={t("System follows your device.")}>
        <div role="group" aria-label={t("Theme")}>
          <Segments>
            {THEMES.map(([value, label]) => (
              <Segment key={value} on={s.theme === value} pick={() => updateSettings({ theme: value })} data={{ "data-theme-choice": value }}>
                {t(label)}
              </Segment>
            ))}
          </Segments>
        </div>
      </Section>

      <div id="practice-settings" className="border-b">
        <Section id="practice" title={t("Practice")}>
          <Field label={t("Card types")} hint={t("Applies to reviews, levels and lessons. A skill drill always serves its own type.")}>
            <div className="divide-y overflow-hidden rounded-xl border">
              {types.map((k) => (
                <Row key={k} mark="check" on={!!s.types[k]} pick={() => updateSettings({ types: { ...s.types, [k]: !s.types[k] } })} title={t(DRILL_NAMES[k])} hint={t(TYPE_HINTS[k])} data={{ "data-type": k }} />
              ))}
            </div>
            <div role="status">
              {none && (
                <p className="types-warning flex gap-2 text-sm font-medium text-destructive">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  {t("All card types are off, so reviews, levels and lessons have no cards. Skill drills still work.")}
                </p>
              )}
            </div>
          </Field>
          <Field label={t("Order")} hint={t("Smart review brings each card back just before you would forget it.")}>
            <Segments>
              <Segment on={s.mode === "smart"} pick={() => updateSettings({ mode: "smart" })} data={{ "data-mode": "smart" }}>
                {t("Smart review")}
              </Segment>
              <Segment on={s.mode === "free"} pick={() => updateSettings({ mode: "free" })} data={{ "data-mode": "free" }}>
                {t("Free practice (shuffle)")}
              </Segment>
            </Segments>
          </Field>
          <Field label={t("New cards per day")} hint={t("The most unseen cards added in one day.")}>
            <Segments>
              {[5, 12, 20].map((n) => (
                <Segment key={n} on={s.newPerDay === n} pick={() => updateSettings({ newPerDay: n })} className="tabular-nums" data={{ "data-new": String(n) }}>
                  {n}
                </Segment>
              ))}
            </Segments>
          </Field>
          <Field label={t("Daily goal")} hint={t("Reviews to aim for each day.")}>
            <Segments>
              {[10, 20, 40].map((n) => (
                <Segment key={n} on={s.goal === n} pick={() => updateSettings({ goal: n })} className="tabular-nums" data={{ "data-goal": String(n) }}>
                  {n}
                </Segment>
              ))}
            </Segments>
          </Field>
        </Section>

        <Section id="audio" title={t("Audio")}>
          <Field label={t("Playback speed")} hint={t("Used by every recitation clip.")}>
            <Segments>
              {SPEEDS.map((v) => (
                // not data-speed: that is the hook of the button that steps through the speeds
                <Segment key={v} on={s.speed === v} pick={() => updateSettings({ speed: v })} className="tabular-nums" dir="ltr" data={{ "data-rate": String(v) }}>
                  {v + "×"}
                </Segment>
              ))}
            </Segments>
          </Field>
          <div className="overflow-hidden rounded-xl border">
            <Row mark="switch" on={s.autoplay} pick={() => updateSettings({ autoplay: !s.autoplay })} title={t("Autoplay audio after flipping")} hint={t("The reciter starts as soon as you see the answer.")} data={{ "data-autoplay": "" }} />
          </div>
        </Section>
      </div>

      <Section id="data" title={t("Your data")} hint={t("Progress is saved only in this browser. Export a backup to keep it safe or to move it to another device.")}>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" id="backup-export" className="h-11 lg:h-9" onClick={download}>
              <Download aria-hidden="true" />
              {t("Export backup")}
            </Button>
            <Button type="button" variant="outline" id="backup-import" className="h-11 lg:h-9" onClick={() => file.current?.click()}>
              <Upload aria-hidden="true" />
              {t("Import backup")}
            </Button>
            <input ref={file} type="file" id="backup-file" accept="application/json,.json" hidden onChange={read} />
          </div>
          <p className="text-sm text-muted-foreground">{t("Importing a backup replaces the progress on this device.")}</p>
        </div>
      </Section>

      {offline && <OfflineSection />}
    </div>
  )
}
