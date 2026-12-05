import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { FormField, Select } from "../../../../src/FormControls.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	form: { display: "grid", gap: space.lg, inlineSize: "min(100%, 22rem)" },
	note: { margin: 0, color: color.muted, fontSize: font.sm },
})

const zones = [
	{ value: "America/Los_Angeles", label: "Pacific Time (Los Angeles)" },
	{ value: "America/New_York", label: "Eastern Time (New York)" },
	{ value: "Europe/Lisbon", label: "Western European Time (Lisbon)" },
	{ value: "Asia/Singapore", label: "Singapore Time" },
] as const

const Message = UiSchema.TaggedEnum({ PickedZone: { zone: Schema.String } })

export const TimeZoneSelect = Html.component({
	name: "TimeZoneSelect",
	model: Schema.Struct({ zone: Schema.String }),
	message: Message,
}).make({
	init: () => ({ zone: "Europe/Lisbon" }),
	update: { PickedZone: ($, { zone }) => $.evolve({ zone }) },
	view: (h, { zone }) =>
		h.div.attrs(sx(styles.form)).children(
			FormField(h, { id: "workspace-zone", label: "Time zone", description: "Due dates and digests use it." }, (attrs) =>
				Select(h).attrs(attrs).value(zone).on("change", ({ value }) => Message.PickedZone({ zone: value })).children(
					zones.map((option) => h.option.key(option.value).attr("value", option.value).children(option.label)),
				)),
			h.p.attrs(sx(styles.note)).children(`Saved as ${zone}.`),
		),
})

export const example = { title: "Select", description: "A native select, so the phone's own picker opens on touch screens.", order: 2 }
