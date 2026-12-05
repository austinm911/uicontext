import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Agenda } from "../../../../src/schedule/Agenda.ts"
import { expandEvents } from "../../../../src/schedule/Events.ts"
import { SegmentedControl } from "../../../../src/SegmentedControl.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { now, teamEvents, today, zone } from "../_shared/schedule.ts"

// The team's next week as a list: the offsite says which of its two days it is, the migration that
// runs past midnight shows under both days, and a press marks the event it would open. Next month
// is empty, and says so.

const styles = stylex.create({
	frame: { display: "grid", gap: space.md, inlineSize: "min(100%, 36rem)", maxBlockSize: 560, overflowY: "auto", overscrollBehavior: "contain" },
})

const Message = UiSchema.TaggedEnum({ OpenedEvent: { occurrence: Schema.String }, PickedRange: { range: Schema.String } })

export const TeamAgenda = Html.component({
	name: "TeamAgenda",
	model: Schema.Struct({ selected: Schema.NullOr(Schema.String), range: Schema.String }),
	message: Message,
}).make({
	init: () => ({ selected: null, range: "week" }),
	update: {
		OpenedEvent: ($, { occurrence }) => $.evolve({ selected: $.model.selected === occurrence ? null : occurrence }),
		PickedRange: ($, { range }) => $.evolve({ range }),
	},
	view: (h, { selected, range }) =>
		h.div.attrs(sx(styles.frame)).children(
			SegmentedControl(h, { label: "Range", size: "sm", value: range, options: [{ value: "week", label: "This week" }, { value: "january", label: "January" }], onChange: (value) => Message.PickedRange({ range: value }) }),
			Agenda(h, {
				occurrences: expandEvents(teamEvents, "2026-12-01T00:00:00Z", "2027-02-01T00:00:00Z").filter((o) => range === "week" || o.repeats !== true),
				from: range === "week" ? today : "2027-01-01",
				days: range === "week" ? 7 : 31,
				timeZone: zone,
				now,
				locale: "en-US",
				label: "Upcoming",
				selected,
				onOpen: (occurrence) => Message.OpenedEvent({ occurrence }),
				empty: [h.a.key("add").attrs({ href: "#" }).children("Add an event")],
			}),
		),
})

export const example = {
	title: "Team agenda",
	description: "A week grouped by day, an event over two days and one past midnight, and an empty month.",
	order: 1,
}
