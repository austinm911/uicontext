import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Chart } from "../../../../src/charts/Chart.ts"
import { ChartX } from "../../../../src/charts/Data.ts"
import { formatTime } from "../../../../src/charts/Format.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { mrr } from "../_shared/metrics.ts"
import { only } from "../../../../src/Emit.ts"

const styles = stylex.create({
	root: { display: "grid", gap: space.md, inlineSize: "100%" },
	note: { margin: 0, minBlockSize: "1.5em", color: color.muted, fontSize: font.sm, fontVariantNumeric: "tabular-nums" },
})

const Message = UiSchema.TaggedEnum({
	ToggledRevenueSeries: { id: Schema.String, hidden: Schema.Boolean },
	HighlightedRevenueMonth: { x: Schema.NullOr(ChartX) },
	SelectedRevenueMonth: { x: ChartX },
})

// The page owns which sources are hidden, so they can live in the URL, and hears which month is read
// and which one was clicked.
export const ControlledRevenue = Html.component({
	name: "ControlledRevenue",
	model: Schema.Struct({ hidden: Schema.Array(Schema.String), reading: Schema.NullOr(ChartX), picked: Schema.NullOr(ChartX) }),
	message: Message,
}).make({
	init: () => ({ hidden: ["existing"], reading: null, picked: null }),
	update: {
		ToggledRevenueSeries: ($, { id, hidden }) => $.evolve({ hidden: (ids) => (hidden ? [...ids, id] : ids.filter((i) => i !== id)) }),
		HighlightedRevenueMonth: ($, { x }) => $.evolve({ reading: x }),
		SelectedRevenueMonth: ($, { x }) => $.evolve({ picked: x }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.root)).children(
			Chart(h, {
				props: {
					type: "area",
					stacked: "stacked",
					label: "Recurring revenue by source",
					series: mrr,
					hidden: model.hidden,
					x: { kind: "time", unit: "month" },
					format: { style: "currency", currency: "USD", digits: 0 },
				},
				onEmit: only({
					RequestedToggle: ({ id, hidden }) => Message.ToggledRevenueSeries({ id, hidden }),
					Highlighted: ({ x }) => Message.HighlightedRevenueMonth({ x }),
					RequestedSelect: ({ x }) => Message.SelectedRevenueMonth({ x }),
				}),
			}),
			h.p.attrs(sx(styles.note)).children(
				model.picked !== null
					? `Opened the report for ${formatTime(Date.parse(`${model.picked}T00:00:00Z`), "month")}.`
					: model.reading !== null
						? `Reading ${formatTime(Date.parse(`${model.reading}T00:00:00Z`), "month")}. Click to open its report.`
						: `Hidden: ${model.hidden.length === 0 ? "nothing" : model.hidden.map((id) => mrr.find((s) => s.id === id)?.label ?? id).join(", ")}.`,
			),
		),
})

export const example = { title: "Controlled", description: "The page owns the hidden series and hears hover and clicks." }
