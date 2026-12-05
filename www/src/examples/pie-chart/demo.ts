import type { Html } from "effect/ui/html"
import { PieChart } from "../../../../src/charts/PieChart.ts"
import { customersByPlan } from "../_shared/metrics.ts"

// Active customers by plan. Hover, tap or arrow to a slice and the middle reads it; hide a plan from
// the legend and the total and shares recount.
export const CustomersByPlan = <M>(h: Html.H<M>) =>
	PieChart(h, {
		props: { label: "Active customers by plan", data: customersByPlan, center: "customers" },
		onEmit: { Highlighted: () => undefined, RequestedSelect: () => undefined, RequestedToggle: () => undefined, RequestedRetry: () => undefined },
	})

export const example = { title: "Customers by plan" }
