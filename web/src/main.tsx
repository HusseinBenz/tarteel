import "./index.css"
import "@/messages"
import { createRoot } from "react-dom/client"
import { flushSync } from "react-dom"
import { App } from "./App"
import { hasCourse } from "@/engine/data"
import { getState, loadState } from "@/engine/store"
import { getAudio } from "@/lib/audio"
import { I18nProvider, translate } from "@/lib/i18n"
import { startRouter } from "@/lib/router"
import { resolveTheme } from "@/lib/theme"

/** A cached page of an earlier release can be paired with this script: it has no #root, but a
 *  header, a <main id="app"> and a footer of its own. Clear those rather than fail. */
function mountPoint(): HTMLElement {
  const found = document.getElementById("root")
  if (found) return found
  document.querySelectorAll("body > :is(a.skip, header, main, footer, dialog), link[data-hb-glass]").forEach((el) => el.remove())
  const made = document.createElement("div")
  made.id = "root"
  document.body.prepend(made)
  return made
}

const root = mountPoint()

if (!hasCourse()) {
  window.TarteelI18n?.use(document.documentElement.lang === "ar" ? "ar" : "en")
  root.textContent = translate("Could not load the course data.")
  document.documentElement.removeAttribute("data-booting")
} else {
  loadState()
  document.documentElement.setAttribute("data-theme", resolveTheme(getState().settings.theme))
  getAudio().setRate(getState().settings.speed)
  startRouter()
  const app = createRoot(root)
  flushSync(() =>
    app.render(
      <I18nProvider>
        <App />
      </I18nProvider>,
    ),
  )
  document.documentElement.removeAttribute("data-booting")

  // Offline support: over https, or on localhost once localStorage "tarteel.sw" is "1".
  try {
    if ("serviceWorker" in navigator && (location.protocol === "https:" || localStorage.getItem("tarteel.sw") === "1")) {
      navigator.serviceWorker.register("sw.js").catch(() => {
        /* the site works without it */
      })
    }
  } catch {
    /* storage blocked */
  }
}
