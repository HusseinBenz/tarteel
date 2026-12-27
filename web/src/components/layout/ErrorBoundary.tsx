import { Component, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { translate } from "@/lib/i18n"

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="space-y-3 rounded-xl border p-5">
        <h2 className="text-xl font-semibold">{translate("Something went wrong")}</h2>
        <p className="text-sm text-muted-foreground">{this.state.error.message}</p>
        <Button asChild>
          <a href="#/">{translate("Home")}</a>
        </Button>
      </div>
    )
  }
}
