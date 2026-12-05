import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { viewOf } from "../../../../src/domain/Record.ts"
import { Board } from "../../../../src/kit/Board.ts"
import { Item, Value } from "../../../../src/kit/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { applyEdit, issueFields, issues } from "../_shared/issues.ts"

// The board opens Peek itself: focus a card and press Space. j and k step through the cards in
// board order, and edits in the sheet are the board's usual RequestedEdit.

const styles = stylex.create({
	frame: { blockSize: 400, inlineSize: "100%" },
})

const Message = UiSchema.TaggedEnum({
	RequestedEditIssue: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
})

export const PeekBoard = Html.component({
	name: "PeekBoard",
	model: Schema.Struct({ records: Schema.Array(Item), outcomes: Schema.Array(Outcome) }),
	message: Message,
}).make({
	init: () => ({ records: issues, outcomes: [] }),
	update: {
		RequestedEditIssue: ($, { request, item, key, value }) =>
			$.evolve({
				records: (records) => records.map((r) => (r.id === item ? applyEdit(r, key, value) : r)),
				outcomes: (o) => [...o.slice(-10), { _tag: "Accepted", request }],
			}),
	},
	view: (h, { records, outcomes }) =>
		h.div.attrs(sx(styles.frame)).children(
			Board(h, {
				props: {
					label: "Issues",
					records,
					fields: issueFields,
					view: viewOf({ groupBy: "status" }, "board"),
					card: [{ key: "assignee", at: "corner" }, { key: "priority", compact: true }],
					selectable: false,
					outcomes,
				},
				onEmit: {
					RequestedEdit: (edit) => Message.RequestedEditIssue(edit),
					RequestedView: () => undefined,
					RequestedReorder: () => undefined,
					RequestedCreate: () => undefined,
					RequestedOpen: () => undefined,
					RequestedAction: () => undefined,
					Selected: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "In a board",
	description: "Focus a card and press Space to peek; j and k move between cards without closing it.",
	order: 2,
	stage: "fill",
	uses: "board",
}
