import { BookOpen, CalendarCheck2, Library, Repeat } from "lucide-react"
import type { Section } from "@/lib/router"

export const DESTINATIONS: { section: Section; to: string; label: string; icon: typeof BookOpen }[] = [
  { section: "today", to: "/", label: "Today", icon: CalendarCheck2 },
  { section: "learn", to: "/learn", label: "Learn", icon: BookOpen },
  { section: "practice", to: "/practice", label: "Practice", icon: Repeat },
  { section: "reference", to: "/reference", label: "Reference", icon: Library },
]
