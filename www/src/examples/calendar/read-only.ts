import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Calendar } from "../../../../src/kit/Calendar.ts"
import { sx } from "../../../../src/Sx.ts"
import { issueFields, issues } from "../_shared/issues.ts"

// A calendar shared with people who can look but not change: `readOnly` turns off dragging and
// adding, and the month is in the address as links the app prints.

const styles = stylex.create({
	frame: { display: "flex", flexDirection: "column", minBlockSize: 600, inlineSize: "100%" },
})

const Message = UiSchema.TaggedEnum({ RequestedMonthShared: { month: Schema.String } })

export const SharedCalendar = Html.component({
	name: "SharedCalendar",
	model: Schema.Struct({ month: Schema.String }),
	message: Message,
}).make({
	init: () => ({ month: "2026-12" }),
	update: { RequestedMonthShared: ($, { month }) => $.evolve({ month }) },
	view: (h, { month }) =>
		h.div.attrs(sx(styles.frame)).children(
			Calendar(h, {
				props: {
					label: "Release plan",
					records: issues,
					fields: issueFields,
					view: { start: "due" },
					month,
					today: "2026-12-01",
					readOnly: "You can view this calendar, not edit it.",
					locale: "en-US",
					agentId: "calendar-shared",
				},
				onEmit: {
					RequestedMonth: ({ month }) => Message.RequestedMonthShared({ month }),
					RequestedEdit: () => undefined,
					RequestedOpen: () => undefined,
					RequestedCreate: () => undefined,
					RequestedAction: () => undefined,
					RequestedReorder: () => undefined,
					RequestedView: () => undefined,
					Selected: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "Read only",
	description: "People who can view but not edit see the same month, without dragging or adding.",
	order: 3,
	stage: "fill",
}
