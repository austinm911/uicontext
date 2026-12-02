import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { Calendar } from "../../../../src/kit/Calendar.ts"
import { Item, Value } from "../../../../src/kit/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { applyDealEdit, dealFields, deals } from "../_shared/deals.ts"

// A sales team's expected close dates. December 4 is busy: the day shows two deals and a button
// for the rest. One deal is locked while finance reviews it, so it can't be dragged.

const styles = stylex.create({
	frame: { display: "flex", flexDirection: "column", minBlockSize: 620, inlineSize: "100%" },
})

const Message = UiSchema.TaggedEnum({
	RequestedMonthDeals: { month: Schema.String },
	RequestedEditDeal: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
})

export const CloseDates = Html.component({
	name: "CloseDates",
	model: Schema.Struct({ month: Schema.String, records: Schema.Array(Item), outcomes: Schema.Array(Outcome) }),
	message: Message,
}).make({
	init: () => ({ month: "2026-12", records: deals, outcomes: [] }),
	update: {
		RequestedMonthDeals: ($, { month }) => $.evolve({ month }),
		RequestedEditDeal: ($, { request, item, key, value }) =>
			$.evolve({
				records: (records) => records.map((r) => (r.id === item ? applyDealEdit(r, key, value) : r)),
				outcomes: (o) => [...o.slice(-10), { _tag: "Accepted", request }],
			}),
	},
	view: (h, { month, records, outcomes }) =>
		h.div.attrs(sx(styles.frame)).children(
			Calendar(h, {
				props: {
					label: "Deals",
					records,
					fields: dealFields,
					// won and lost deals have closed: the calendar shows the open ones
					view: { start: "close", filter: { match: "all", conditions: [{ key: "stage", op: "isNot", value: ["won", "lost"] }] } },
					chip: ["owner"],
					perDay: 3,
					month,
					today: "2026-12-01",
					weekStart: 1,
					outcomes,
					locale: "en-US",
					agentId: "calendar-deals",
				},
				onEmit: {
					RequestedMonth: ({ month }) => Message.RequestedMonthDeals({ month }),
					RequestedEdit: (edit) => Message.RequestedEditDeal(edit),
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
	title: "Close dates",
	description: "Open deals by expected close, weeks from Monday. A busy day folds its extra deals behind a button.",
	order: 2,
	stage: "fill",
}
