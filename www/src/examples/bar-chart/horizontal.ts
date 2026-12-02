import type { Html } from "@effect/ui/html"
import { Chart } from "../../../../src/charts/Chart.ts"
import { usagePerSeat } from "../_shared/metrics.ts"

// Who used the product most this month. Sideways bars give long names room, and each bar carries
// its value at the tip.
export const UsagePerSeat = <M>(h: Html.H<M>) =>
	Chart(h, {
		props: {
			type: "bar",
			horizontal: true,
			label: "Hours of use per seat, this month",
			series: usagePerSeat,
			x: { kind: "category", label: "Seat" },
			format: { style: "unit", unit: "hour", digits: 0 },
			height: 280,
		},
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, Toggled: () => undefined, RequestedRetry: () => undefined },
	})

export const example = { title: "Sideways", description: "Ranked bars with long names and values at the tips. Up and Down step through them.", stage: "fill" }
