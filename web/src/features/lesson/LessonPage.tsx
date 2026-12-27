/* One lesson in the focus layout: Learn the rule, Listen to it, Practice it. */
import { useEffect } from "react"
import { FocusShell } from "@/components/layout/FocusShell"
import { getCourse, type Step } from "@/engine/data"
import { markSeen, useStore } from "@/engine/store"
import { useI18n } from "@/lib/i18n"
import { LearnStep } from "./LearnStep"
import { ListenStep } from "./ListenStep"
import { PracticeStep } from "./PracticeStep"
import { Stepper } from "./Stepper"

export function LessonPage({ id, step }: { id: string; step: Step }) {
  const { lang } = useI18n()
  const lesson = getCourse(lang).D.lessons[id]
  const seen = useStore().lessons[id]?.seen
  useEffect(() => markSeen(id, step), [id, step])

  return (
    <FocusShell exitHref={"#/learn/" + lesson.level} title={lesson.title} nav={<Stepper id={id} step={step} seen={seen} />} width={step === "try" ? "session" : "lesson"}>
      {step === "learn" && <LearnStep lesson={lesson} />}
      {step === "see" && <ListenStep lesson={lesson} />}
      {step === "try" && <PracticeStep key={id} lesson={lesson} />}
    </FocusShell>
  )
}
