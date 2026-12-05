import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { FormField } from "../../../../src/FormControls.ts"
import { SegmentedControl } from "../../../../src/SegmentedControl.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	field: { inlineSize: "min(100%, 22rem)" },
})

const Message = UiSchema.TaggedEnum({ PickedAppearance: { value: Schema.String } })

export const AppearanceField = Html.component({
	name: "AppearanceField",
	model: Schema.Struct({ appearance: Schema.String }),
	message: Message,
}).make({
	init: () => ({ appearance: "system" }),
	update: { PickedAppearance: ($, { value }) => $.evolve({ appearance: value }) },
	view: (h, { appearance }) =>
		FormField(h, { id: "appearance", label: "Appearance", description: "System follows your device.", group: true, style: styles.field }, (field) =>
			SegmentedControl(h, {
				value: appearance,
				fullWidth: true,
				options: [
					{ value: "light", label: "Light" },
					{ value: "dark", label: "Dark" },
					{ value: "system", label: "System" },
				],
				field,
				onChange: (value) => Message.PickedAppearance({ value }),
			})),
})

export const example = {
	title: "In a field, full width",
	description: "With `fullWidth` the segments share the field's width. The field's label names the group.",
	order: 1,
}
