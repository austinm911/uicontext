import type { Html } from "@effect/ui/html"
import { Sparkline } from "../../../../src/charts/Sparkline.ts"

export const SignupTrend = <M>(h: Html.H<M>, weekly: ReadonlyArray<number>) =>
	Sparkline(h, { values: weekly, label: "Signups, last 12 weeks" })
