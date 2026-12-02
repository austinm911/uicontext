import type { Html } from "@effect/ui/html"
import { Chart } from "../../../../src/charts/Chart.ts"
import { deploysPerDay } from "../_shared/metrics.ts"

// Ninety days of production deploys, failures stacked on top in red. Weekends sit low.
export const DeploysPerDay = <M>(h: Html.H<M>) =>
	Chart(h, {
		props: {
			type: "bar",
			stacked: "stacked",
			label: "Deploys per day, last 90 days",
			series: deploysPerDay,
			x: { kind: "time", unit: "day", label: "Day" },
			empty: "No deploys in this period.",
		},
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, Toggled: () => undefined, RequestedRetry: () => undefined },
	})

export const example = { title: "Stacked", description: "Ninety bars, stacked, with a total in the tooltip. Labels thin out to fit.", stage: "fill" }
