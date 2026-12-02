import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { View, viewOf } from "../../../../src/domain/Record.ts"
import { Board } from "../../../../src/kit/Board.ts"
import { Item, Value } from "../../../../src/kit/Property.ts"
import { collectionKeymap, KeymapLegend } from "../../../../src/kit/RecordKeys.ts"
import { sx } from "../../../../src/Sx.ts"
import { applyEdit, issueFields, issues, issueShortcuts } from "../_shared/issues.ts"

const styles = stylex.create({
	stack: { display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 20 },
	frame: { blockSize: 440, inlineSize: "100%" },
})

const Message = UiSchema.TaggedEnum({
	RequestedEditIssue: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	RequestedIssueView: { view: View },
})

export const IssueBoard = Html.component({
	name: "IssueBoard",
	model: Schema.Struct({ records: Schema.Array(Item), outcomes: Schema.Array(Outcome), view: View }),
	message: Message,
}).make({
	init: () => ({ records: issues, outcomes: [], view: viewOf({ groupBy: "status" }, "board") }),
	update: {
		// A move is an edit of the column's field, and so is a pick from s, p or a on a focused card.
		// Apply it, then answer the request: a real app saves first and answers `Refused` when it can't.
		RequestedEditIssue: ($, { request, item, key, value }) =>
			$.evolve({
				records: (records) => records.map((r) => (r.id === item ? applyEdit(r, key, value) : r)),
				outcomes: (outcomes) => [...outcomes.slice(-10), { _tag: "Accepted", request }],
			}),
		RequestedIssueView: ($, { view }) => $.evolve({ view }),
	},
	view: (h, { records, outcomes, view }) =>
		h.div.attrs(sx(styles.stack)).children(
			h.div.attrs(sx(styles.frame)).children(
				Board(h, {
					props: {
						label: "Issues",
						records,
						fields: issueFields,
						view,
						card: [{ key: "assignee", at: "corner" }, { key: "priority", compact: true }, { key: "labels" }, { key: "due" }],
						// single keys open a field's picker on the focused card (or every selected one)
						shortcuts: issueShortcuts,
						create: "New issue",
						outcomes,
					},
					onEmit: {
						RequestedEdit: (edit) => Message.RequestedEditIssue(edit),
						RequestedView: ({ view }) => Message.RequestedIssueView({ view }),
						RequestedReorder: () => undefined,
						RequestedCreate: () => undefined,
						RequestedOpen: () => undefined,
						RequestedAction: () => undefined,
						Selected: () => undefined,
					},
				}),
			),
			KeymapLegend(h, collectionKeymap(issueShortcuts), "Board keyboard shortcuts"),
		),
})

export const example = { title: "By status", stage: "fill" }
