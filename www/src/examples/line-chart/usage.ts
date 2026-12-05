import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Chart } from "../../../../src/charts/Chart.ts"
import { ChartX, type ChartSeries } from "../../../../src/charts/Data.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({
	SelectedLatencyPoint: { x: ChartX },
})

export const LatencyChart = (h: Html.H<typeof Message.Type>, series: ReadonlyArray<ChartSeries>) =>
	Chart(h, {
		props: {
			type: "line",
			label: "API latency, last 24 hours",
			series,
			x: { kind: "time" },
			format: { style: "unit", unit: "millisecond", digits: 0 },
		},
		onEmit: only({
			// open the traces for the moment someone clicked
			RequestedSelect: ({ x }) => Message.SelectedLatencyPoint({ x }),
		}),
	})
