import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Chart } from "../../../../src/charts/Chart.ts"
import { ChartStatus } from "../../../../src/charts/Data.ts"
import { SegmentedControl } from "../../../../src/SegmentedControl.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { signupsByPlan } from "../_shared/metrics.ts"

const styles = stylex.create({ root: { display: "grid", gap: space.lg, inlineSize: "100%" } })

const Shown = Schema.Literals(["ready", "loading", "refreshing", "error", "empty"])
const labels = { ready: "Data", loading: "Loading", refreshing: "Refreshing", error: "Failed", empty: "Empty" } as const

const Message = UiSchema.TaggedEnum({
	PickedChartState: { state: Shown },
	RequestedRetrySignups: {},
})

// Every chart shares these states, in the plot's own height so nothing shifts: a quiet placeholder
// on first load, the last data dimmed while it refreshes, a failure with Retry, and an empty period.
export const ChartStates = Html.component({
	name: "ChartStates",
	model: Schema.Struct({ state: Shown }),
	message: Message,
}).make({
	init: () => ({ state: "error" as const }),
	update: {
		PickedChartState: ($, { state }) => $.evolve({ state }),
		RequestedRetrySignups: ($) => $.evolve({ state: "ready" }),
	},
	view: (h, model) => {
		const status: ChartStatus = model.state === "empty" ? "ready" : model.state
		return h.div.attrs(sx(styles.root)).children(
			SegmentedControl(h, {
				label: "State",
				value: model.state,
				options: Shown.literals.map((value) => ({ value, label: labels[value] })),
				onChange: (state) => Message.PickedChartState({ state: Schema.is(Shown)(state) ? state : "ready" }),
			}),
			Chart(h, {
				props: {
					type: "bar",
					stacked: "stacked",
					label: "Weekly signups by plan",
					series: model.state === "empty" ? signupsByPlan.map((s) => ({ ...s, points: [] })) : signupsByPlan,
					x: { kind: "time", unit: "week" },
					status,
					error: "The analytics service didn't answer in time.",
					empty: "No signups in this period. Try a longer range.",
				},
				onEmit: {
					RequestedRetry: () => Message.RequestedRetrySignups(),
					Highlighted: () => undefined,
					RequestedSelect: () => undefined,
					RequestedToggle: () => undefined,
				},
			}),
		)
	},
})

export const example = { title: "States", uses: "line-chart segmented-control" }
