/* data-theme on <html> is always "light" or "dark": tajweed.css depends on it. */
import { useEffect } from "react"
import { getState, updateSettings, useStore, type Settings } from "@/engine/store"
import { useMediaQuery } from "./media"

export type ThemeSetting = Settings["theme"]
export type Theme = "light" | "dark"
const DARK = "(prefers-color-scheme: dark)"

export function resolveTheme(setting: ThemeSetting, systemDark = window.matchMedia(DARK).matches): Theme {
  return setting === "light" || setting === "dark" ? setting : systemDark ? "dark" : "light"
}

export function useResolvedTheme(): Theme {
  const setting = useStore().settings.theme
  return resolveTheme(setting, useMediaQuery(DARK))
}

/** Keeps <html data-theme> in step with the setting and the system. Used once, in App. */
export function useThemeSync(): void {
  const theme = useResolvedTheme()
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme)
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0a0a0a" : "#ffffff")
  }, [theme])
}

export function toggleTheme(): void {
  updateSettings({ theme: resolveTheme(getState().settings.theme) === "dark" ? "light" : "dark" })
}
