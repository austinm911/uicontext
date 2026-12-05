import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { TimeField } from "../../../../src/TimePicker.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { only } from "../../../../src/Emit.ts"

// A time typed part by part, on each locale's clock. The arrow keys step the minutes by 15, and
// typing 13 to 23 in a 12-hour field reads as PM.

const styles = stylex.create({
	row: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(11rem, 1fr))", gap: space.lg, inlineSize: "min(100%, 30rem)" },
})

const Message = UiSchema.TaggedEnum({ CommittedStart: { value: Schema.NullOr(Schema.String) } })

export const ShiftStart = Html.component({
	name: "ShiftStart",
	model: Schema.Struct({ start: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ start: "21:30" }),
	update: { CommittedStart: ($, { value }) => $.evolve({ start: value }) },
	view: (h, { start }) =>
		h.div.attrs(sx(styles.row)).children(
			(["en-US", "en-GB", "de-DE"] as const).map((locale) =>
				TimeField(h, {
					key: locale,
					props: { label: `Night shift (${locale})`, id: `shift-${locale}`, value: start, locale, minuteStep: 15 },
					onEmit: only({ Committed: ({ value }) => Message.CommittedStart({ value }) }),
				}),
			),
		),
})

export const example = {
	title: "Time field",
	description: "One time on three clocks. Arrow keys step 15 minutes; in the 12-hour field, typing 21 reads as 9 PM.",
	order: 2,
}
