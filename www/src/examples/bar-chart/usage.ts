import type { Html } from "@effect/ui/html"
import { Chart } from "../../../../src/charts/Chart.ts"
import type { ChartSeries } from "../../../../src/charts/Data.ts"

export const TicketsByDay = <M>(h: Html.H<M>, series: ReadonlyArray<ChartSeries>) =>
	Chart(h, {
		props: { type: "bar", label: "Tickets by status, this week", series },
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, Toggled: () => undefined, RequestedRetry: () => undefined },
	})
