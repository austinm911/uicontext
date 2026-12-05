import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { RadioGroup } from "../../../../src/RadioGroup.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.xl },
})

const densities = [
	{ value: "compact", label: "Compact" },
	{ value: "comfortable", label: "Comfortable" },
	{ value: "spacious", label: "Spacious" },
]

const Message = UiSchema.TaggedEnum({ PickedDensity: { value: Schema.String } })

export const DensityRow = Html.component({
	name: "DensityRow",
	model: Schema.Struct({ density: Schema.String }),
	message: Message,
}).make({
	init: () => ({ density: "comfortable" }),
	update: { PickedDensity: ($, { value }) => $.evolve({ density: value }) },
	view: (h, { density }) =>
		h.div.attrs(sx(styles.stack)).children(
			RadioGroup(h, {
				key: "density",
				id: "table-density",
				label: "Row density",
				orientation: "horizontal",
				value: density,
				options: densities,
				onChange: (value) => Message.PickedDensity({ value }),
			}),
			// the workspace sets this one; members see it and can move through it, but not change it
			RadioGroup(h, {
				key: "workspace-density",
				id: "workspace-density",
				label: "Workspace default (set by an owner)",
				orientation: "horizontal",
				readOnly: true,
				value: "compact",
				options: densities,
				onChange: (value) => Message.PickedDensity({ value }),
			}),
		),
})

export const example = {
	title: "In a row, and read-only",
	description: "A row of short options wraps on a narrow screen. Read-only keeps the arrow keys working but picks nothing.",
	order: 2,
}
