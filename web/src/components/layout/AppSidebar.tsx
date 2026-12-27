/* Desktop navigation: brand, the four destinations, course progress, then Settings and About. */
import { Info, Settings } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarSeparator } from "@/components/ui/sidebar"
import { getCourse } from "@/engine/data"
import { lessonsDone } from "@/engine/progress"
import { useStore } from "@/engine/store"
import { useI18n } from "@/lib/i18n"
import { Link, useRoute } from "@/lib/router"
import { Brand } from "./Brand"
import { DESTINATIONS } from "./nav"

const item = "h-10 gap-3 px-3 text-sm"

export function AppSidebar() {
  const { t, tx } = useI18n()
  const route = useRoute()
  useStore() // the progress bar follows finished lessons
  const total = getCourse().lessonOrder.length
  const done = lessonsDone()
  const secondary = [
    { name: "settings", to: "/settings", label: "Settings", icon: Settings },
    { name: "about", to: "/about", label: "About", icon: Info },
  ] as const
  return (
    <Sidebar collapsible="none" className="sticky top-0 h-dvh shrink-0 border-e border-sidebar-border">
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border px-4">
        <Brand />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="p-3">
          <nav className="nav" aria-label={t("Main")}>
            <SidebarMenu className="gap-1">
              {DESTINATIONS.map(({ section, to, label, icon: Icon }) => (
                <SidebarMenuItem key={section}>
                  <SidebarMenuButton asChild isActive={route.section === section} className={item}>
                    <Link to={to} aria-current={route.section === section ? "page" : undefined}>
                      <Icon aria-hidden="true" />
                      <span>{t(label)}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </nav>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="gap-3 p-3">
        <div className="course-progress space-y-2 px-3">
          <p className="text-xs font-medium text-muted-foreground">{t("Course progress")}</p>
          <Progress value={total ? (100 * done) / total : 0} className="h-1.5" aria-label={t("Course progress")} />
          <p className="text-xs tabular-nums">{tx("{n} of {total} lessons", { n: done, total })}</p>
        </div>
        <SidebarSeparator className="mx-0" />
        <SidebarMenu className="gap-1">
          {secondary.map(({ name, to, label, icon: Icon }) => (
            <SidebarMenuItem key={name}>
              <SidebarMenuButton asChild isActive={route.name === name} className={item}>
                <Link to={to} aria-current={route.name === name ? "page" : undefined}>
                  <Icon aria-hidden="true" />
                  <span>{t(label)}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
