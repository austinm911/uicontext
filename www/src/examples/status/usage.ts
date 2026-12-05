import type { Html } from "effect/ui/html"
import { StatusBadge } from "../../../../src/kit/StatusBadge.ts"

export const RunState = <M>(h: Html.H<M>) => StatusBadge(h, { tone: "info", label: "Running" })

