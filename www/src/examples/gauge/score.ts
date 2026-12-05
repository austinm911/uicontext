import type { Html } from "effect/ui/html"
import { Gauge } from "../../../../src/charts/Gauge.ts"

// customer satisfaction this quarter, out of 5, with the team's goal marked
export const Satisfaction = <M>(h: Html.H<M>) =>
	Gauge(h, {
		label: "Customer satisfaction, Q4",
		value: 4.3,
		min: 1,
		max: 5,
		target: 4.5,
		size: 240,
		format: { style: "number", digits: 1 },
	})

export const example = {
	title: "A score against a goal",
	description: "Without `bands` the arc takes the first chart color. `target` marks the goal on the track.",
	order: 1,
}
