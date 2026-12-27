/* What Tarteel is, how it teaches, and whose work it uses (see NOTICE.md). */
import type { ReactNode } from "react"
import { useI18n } from "@/lib/i18n"
import { Link } from "@/lib/router"

const TEACHING = [
  ["Recall before you listen.", "You recite each fragment from memory first, then check it. Retrieving an answer strengthens memory more than rereading it."],
  ["Spaced reviews.", "Each card returns after a growing interval, timed for just before you would forget it."],
  ["Mixed practice.", "Reviews mix rules from different lessons, and the identify cards make you tell similar rules apart."],
  ["Listen, then echo.", "Listen and repeat alternates the reciter with a silent turn for you, at full or reduced speed."],
  ["Feedback you can see and hear.", "Words light up as they are recited, and your own recording plays next to the reciter’s, so you can hear what to adjust."],
]
const RECITATION = "Recitation: Mahmoud Khalil Al-Husary (Murattal), via EveryAyah.com."
const CREDITS = [
  "Quran text, KFGQPC Uthmanic Hafs font © King Fahd Glorious Quran Printing Complex, used unmodified under its free-use license.",
  "Tajweed annotation, word timings and word-by-word meanings via the Quran.com API.",
  RECITATION,
  "Interface fonts: IBM Plex Sans Arabic and DM Sans (SIL Open Font License).",
  "Interface built with React, shadcn/ui, Radix and Lucide (MIT and ISC licenses).",
  "Natural-madd coloring on unmarked letters is added by this project.",
]

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  )
}

export function AboutPage() {
  const { lang, t } = useI18n()
  return (
    <div className="mx-auto max-w-[65ch] space-y-10 text-base leading-7">
      <div className="space-y-5">
        <p className="text-lg leading-8">
          {lang === "ar" ? (
            t("Tarteel means reciting the Quran slowly, clearly and in order. Learn tajweed through guided lessons, recitation examples, and flashcards.")
          ) : (
            <>
              {t("Tarteel (")}
              <span className="ar-inline" lang="ar">
                ترتيل
              </span>
              {t(") means reciting the Quran slowly, clearly and in order. Learn tajweed through guided lessons, recitation examples, and flashcards.")}
            </>
          )}
        </p>
        <p className="rounded-xl bg-muted px-4 py-3">
          <strong className="block font-semibold">{t("Please learn with a teacher.")}</strong>
          {t("Tajweed is learned by listening and reciting back to someone qualified. Use this as practice between lessons, not as a replacement.")}
        </p>
      </div>

      <Part title={t("How Tarteel teaches")}>
        <ul className="divide-y border-y">
          {TEACHING.map(([head, body]) => (
            <li key={head} className="py-3">
              <h3 className="font-semibold">{t(head)}</h3>
              <p className="text-muted-foreground">{t(body)}</p>
            </li>
          ))}
        </ul>
      </Part>

      <Part title={t("Counts and lengths")}>
        <p>{t("Lengths of madd follow the common teaching for Hafs ʿan ʿĀṣim (Shāṭibiyyah): natural 2, connected and separated 4 to 5, necessary 6, and 2, 4 or 6 on stopping. If your teacher uses a different length, follow your teacher.")}</p>
      </Part>

      <Part title={t("Your progress")}>
        <p>{t("Progress is saved only in this browser. Export a backup to keep it safe or to move it to another device.")}</p>
        <p>
          <Link to="/settings" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">
            {t("Backup and offline audio are in Settings")}
          </Link>
        </p>
      </Part>

      <Part title={t("Credits")}>
        <ul className="list-disc space-y-2 ps-5 text-sm leading-6">
          {CREDITS.map((c) => (
            <li key={c}>
              {t(c)}
              {c === RECITATION && " " + t("The rights to the recording remain with their owners.")}
            </li>
          ))}
        </ul>
      </Part>
    </div>
  )
}
