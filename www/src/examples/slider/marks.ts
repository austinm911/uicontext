import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Slider } from "../../../../src/Slider.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.md, inlineSize: "min(100%, 24rem)" },
	saved: { margin: 0, fontSize: font.sm, color: color.muted },
})

const Message = UiSchema.TaggedEnum({ MovedCreativity: { value: Schema.Number }, CommittedCreativity: { value: Schema.Number } })

// an agent's creativity: named stops, and the setting saves once, when you let go
export const AgentCreativity = Html.component({
	name: "AgentCreativity",
	model: Schema.Struct({ value: Schema.Number, saved: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ value: 0.4, saved: 0.4 }),
	update: {
		MovedCreativity: ($, { value }) => $.evolve({ value }),
		CommittedCreativity: ($, { value }) => $.evolve({ saved: value }),
	},
	view: (h, { value, saved }) =>
		h.div.attrs(sx(styles.stack)).children(
			Slider(h, {
				label: "Creativity",
				value,
				min: 0,
				max: 1,
				step: 0.1,
				largeStep: 0.5,
				marks: [
					{ value: 0, label: "Precise" },
					{ value: 0.5, label: "Balanced" },
					{ value: 1, label: "Creative" },
				],
				format: (n) => n.toFixed(1),
				onMove: (next) => Message.MovedCreativity({ value: next }),
				onCommit: (next) => Message.CommittedCreativity({ value: next }),
			}),
			h.p.attrs({ role: "status", ...sx(styles.saved) }).children(`Saved: ${saved.toFixed(1)}`),
		),
})

export const example = {
	title: "Marks, and saving on release",
	description: "Labelled stops under the track. `onMove` follows the thumb; `onCommit` saves once the drag or key press is done.",
	order: 1,
}
