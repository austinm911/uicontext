import type { Html } from "@effect/ui/html"
import { Badge } from "../../../../src/Badge.ts"

export const PlanBadge = <M>(h: Html.H<M>) => Badge(h, { tone: "accent" }).children("Team plan")
