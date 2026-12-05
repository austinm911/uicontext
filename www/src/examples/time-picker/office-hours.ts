import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { formatTimeOfDay } from "../../../../src/dates/DateMath.ts"
import { sx } from "../../../../src/Sx.ts"
import { TimePicker } from "../../../../src/TimePicker.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

// A support team's hours. Type a time the way you'd write it ("930a", "17:30", "noon") or pick one
// from the list. The end has to come after the start, which the app checks and says.

const styles = stylex.create({
	form: { display: "grid", gap: space.lg, inlineSize: "min(100%, 26rem)" },
	row: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(10rem, 1fr))", gap: space.md, alignItems: "start" },
	summary: { margin: 0, fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums" },
})

const Message = UiSchema.TaggedEnum({
	PickedOpens: { value: Schema.NullOr(Schema.String) },
	PickedCloses: { value: Schema.NullOr(Schema.String) },
})

export const SupportHours = Html.component({
	name: "SupportHours",
	model: Schema.Struct({ opens: Schema.NullOr(Schema.String), closes: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ opens: "09:00", closes: "17:30" }),
	update: {
		PickedOpens: ($, { value }) => $.evolve({ opens: value }),
		PickedCloses: ($, { value }) => $.evolve({ closes: value }),
	},
	view: (h, { opens, closes }) => {
		const backwards = opens !== null && closes !== null && closes <= opens
		return h.div.attrs(sx(styles.form)).children(
			h.div.attrs(sx(styles.row)).children(
				TimePicker(h, {
					key: "opens",
					props: { label: "Opens", value: opens, step: 30, locale: "en-US", name: "opens" },
					onEmit: { RequestedChange: ({ value }) => Message.PickedOpens({ value }) },
				}),
				TimePicker(h, {
					key: "closes",
					props: { label: "Closes", value: closes, step: 30, locale: "en-US", name: "closes", error: backwards ? "Closing time comes after opening time." : null },
					onEmit: { RequestedChange: ({ value }) => Message.PickedCloses({ value }) },
				}),
			),
			h.p.attrs(sx(styles.summary)).children(
				opens === null || closes === null || backwards
					? "Set both times to publish your hours."
					: `Customers see: Open ${formatTimeOfDay(opens, "en-US")} – ${formatTimeOfDay(closes, "en-US")}, Monday to Friday.`,
			),
		)
	},
})

export const example = {
	title: "Office hours",
	description: "Type “930a”, “17:30” or “noon”, or pick from the list. The app checks the end comes after the start.",
	order: 1,
}
