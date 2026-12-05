import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { DateTimePicker } from "../../../../src/DateTimePicker.ts"
import { sx } from "../../../../src/Sx.ts"

// A maintenance window on the night New York's clocks go forward. 2:30 AM doesn't happen that
// night, so the picker sets 3:30 AM and says why. Pick Nov 7, 2027 at 1:30 AM to see a time that
// happens twice.

const styles = stylex.create({ frame: { inlineSize: "min(100%, 30rem)" } })

const Message = UiSchema.TaggedEnum({
	PickedWindow: { value: Schema.NullOr(Schema.String), timeZone: Schema.String },
})

export const MaintenanceWindow = Html.component({
	name: "MaintenanceWindow",
	model: Schema.Struct({ window: Schema.NullOr(Schema.String), zone: Schema.String }),
	message: Message,
}).make({
	init: () => ({ window: "2027-03-14T02:30", zone: "America/New_York" }),
	update: { PickedWindow: ($, { value, timeZone }) => $.evolve({ window: value, zone: timeZone }) },
	view: (h, { window, zone }) =>
		h.div.attrs(sx(styles.frame)).children(DateTimePicker(h, {
			props: { label: "Maintenance starts", value: window, timeZone: zone, now: "2026-12-02T15:00:00Z", localZone: "America/New_York", locale: "en-US", step: 30 },
			onEmit: { RequestedChange: ({ value, timeZone }) => Message.PickedWindow({ value, timeZone }) },
		})),
})

export const example = {
	title: "Clock changes",
	description: "A time the clocks skip moves to the one that happens, and a time that happens twice is the first. Either way, a note says so.",
	order: 2,
}
