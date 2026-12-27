/* The browse layout (Today, Learn, Practice, Reference, Settings, About). */
import { useState, type ReactNode } from "react"
import { SidebarProvider } from "@/components/ui/sidebar"
import { useI18n } from "@/lib/i18n"
import { useIsDesktop } from "@/lib/media"
import { Link, useRoute } from "@/lib/router"
import { routeTitle } from "@/lib/titles"
import { cn } from "@/lib/utils"
import { AppSidebar } from "./AppSidebar"
import { HideTitleContext } from "./shell-context"
import { TabBar } from "./TabBar"
import { TopBar } from "./TopBar"

function Footer() {
  const { t } = useI18n()
  return (
    <footer className="foot border-t">
      <div className="mx-auto w-full max-w-[1104px] space-y-1 px-4 py-6 text-xs text-muted-foreground sm:px-6 lg:px-8">
        <p>
          {t("Text: Madinah Mushaf (Hafs ʿan ʿĀṣim) in the")} <abbr title={t("King Fahd Glorious Quran Printing Complex")}>{t("KFGQPC")}</abbr> {t("Uthmanic script. Tajweed annotation and word timings via Quran.com. Recitation: Mahmoud Khalil Al-Husary.")}
        </p>
        <p>
          {t("Tarteel is a study aid. Please learn with a qualified teacher, and recite back to them.")}{" "}
          <Link to="/about" className="underline underline-offset-2 hover:text-foreground">
            {t("About & credits")}
          </Link>
        </p>
      </div>
    </footer>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const { lang } = useI18n()
  const desktop = useIsDesktop()
  const route = useRoute()
  const [hidden, setHidden] = useState(false)
  const title = hidden ? null : routeTitle(route, lang)
  return (
    <HideTitleContext.Provider value={setHidden}>
      <SidebarProvider className="min-h-dvh">
        {desktop && <AppSidebar />}
        <div className={cn("flex min-w-0 flex-1 flex-col", !desktop && "pb-[calc(4rem+env(safe-area-inset-bottom))]")}>
          <TopBar desktop={desktop} title={title} />
          <main id="app" tabIndex={-1} className="mx-auto w-full max-w-[1104px] flex-1 px-4 py-5 outline-none sm:px-6 lg:px-8 lg:py-8">
            {!desktop && title !== null && <h1 className="mb-4 text-2xl font-semibold">{title}</h1>}
            {children}
          </main>
          <Footer />
        </div>
        {!desktop && <TabBar />}
      </SidebarProvider>
    </HideTitleContext.Provider>
  )
}
