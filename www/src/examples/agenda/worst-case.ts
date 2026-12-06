import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Agenda } from "../../../../src/schedule/Agenda.ts"
import { expandEvents } from "../../../../src/schedule/Events.ts"
import { sx } from "../../../../src/Sx.ts"
import { now, today, zone } from "../_shared/schedule.ts"
import { worstEvents } from "../time-grid/worst-events.ts"

// a long title with a link for its place, no title, five minutes, six calls at once, eight all-day
// events on one day, a trip that is day 19 of 57, and a deploy over two midnights, in a narrow column
const styles = stylex.create({
	frame: { inlineSize: "min(100%, 22rem)", maxBlockSize: 560, overflowY: "auto", overscrollBehavior: "contain" },
})

const Message = UiSchema.TaggedEnum({ OpenedEvent: { occurrence: Schema.String } })

export const AgendaWorstCase = Html.component({
	name: "AgendaWorstCase",
	model: Schema.Struct({ selected: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ selected: null }),
	update: {
		OpenedEvent: ($, { occurrence }) => $.evolve({ selected: $.model.selected === occurrence ? null : occurrence }),
	},
	view: (h, { selected }) =>
		h.div.attrs(sx(styles.frame)).children(
			Agenda(h, {
				occurrences: expandEvents(worstEvents, "2026-11-01T00:00:00Z", "2027-01-31T00:00:00Z"),
				from: today,
				days: 7,
				timeZone: zone,
				now,
				locale: "en-US",
				label: "Upcoming",
				selected,
				onOpen: (occurrence) => Message.OpenedEvent({ occurrence }),
			}),
		),
})

export const example = { title: "Worst case" }
