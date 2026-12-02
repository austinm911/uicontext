import type { Html } from "@effect/ui/html"
import { Heatmap } from "../../../../src/charts/Heatmap.ts"
import { deployDays } from "../_shared/metrics.ts"

// A year of production deploys. Hover or tap a day, or focus the calendar and use the arrow keys:
// left and right move a week, up and down a day.
export const DeployCalendar = <M>(h: Html.H<M>) =>
	Heatmap(h, {
		props: { label: "Production deploys", days: deployDays, end: "2026-11-30", noun: { one: "deploy", other: "deploys" } },
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, RequestedRetry: () => undefined },
	})

export const example = { title: "Deploys", stage: "fill" }
