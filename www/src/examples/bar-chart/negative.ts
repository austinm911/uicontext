import type { Html } from "@effect/ui/html"
import { Chart } from "../../../../src/charts/Chart.ts"
import type { ChartSeries } from "../../../../src/charts/Data.ts"

const months = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]
const added = [412, 388, 455, 501, 476, 530]
const removed = [-120, -164, -98, -210, -142, -188]

const seats: ReadonlyArray<ChartSeries> = [
	{ id: "added", label: "Seats added", color: 3, points: months.map((x, i) => ({ x, y: added[i] ?? 0 })) },
	{ id: "removed", label: "Seats removed", color: 8, points: months.map((x, i) => ({ x, y: removed[i] ?? 0 })) },
]

// Seats added and removed each month. Removals grow down from the zero line, which is drawn
// stronger than the grid.
export const SeatChanges = <M>(h: Html.H<M>) =>
	Chart(h, {
		props: { type: "bar", stacked: "stacked", label: "Seats added and removed per month", series: seats },
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, Toggled: () => undefined, RequestedRetry: () => undefined },
	})

export const example = { title: "Below zero", description: "Negative values stack down from zero, rounded at their own end.", stage: "fill" }
