/* Course text that may contain Arabic: in the English edition, Arabic runs get the Mushaf font. */
import { Fragment } from "react"
import { useI18n } from "./i18n"

const AR_RUN = /((?:[؀-ۿݐ-ݿ‌]+(?:\s+(?=[؀-ۿݐ-ݿ]))?)+)/g

export function Rich({ children }: { children: string | null | undefined }) {
  const { lang } = useI18n()
  const text = children ?? ""
  if (lang === "ar") return <>{text}</>
  return (
    <>
      {text.split(AR_RUN).map((part, i) =>
        i % 2 ? (
          <span key={i} className="ar-inline" lang="ar">
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  )
}
