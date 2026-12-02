import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Board } from "../../../src/kit/Board.ts"
import { Outcome } from "../../../src/domain/Outcome.ts"
import { Item, Value } from "../../../src/kit/Property.ts"
import { sx } from "../../../src/Sx.ts"
import { issueFields, issues } from "./data.ts"

const styles = stylex.create({
	frame: { blockSize: 440, inlineSize: "100%" },
})

const Message = UiSchema.TaggedEnum({
	RequestedEditIssue: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
})

export const IssueBoard = Html.component({
	name: "IssueBoard",
	model: Schema.Struct({ items: Schema.Array(Item), outcomes: Schema.Array(Outcome) }),
	message: Message,
}).make({
	init: () => ({ items: issues, outcomes: [] }),
	update: {
		// A move is an edit of the column's field. Apply it, then answer the request: a real app
		// saves first and answers with a `Refused` outcome when the server says no.
		RequestedEditIssue: ($, { request, item, key, value }) =>
			$.evolve({
				items: (items) => items.map((i) => (i.id === item ? { ...i, values: { ...i.values, [key]: value } } : i)),
				outcomes: (outcomes) => [...outcomes.slice(-10), { _tag: "Accepted", request }],
			}),
	},
	view: (h, { items, outcomes }) =>
		h.div.attrs(sx(styles.frame)).children(
			Board(h, {
				props: {
					label: "Issues",
					items,
					properties: issueFields,
					groupBy: "status",
					card: [{ key: "assignee", at: "corner" }, { key: "priority", compact: true }, { key: "labels" }, { key: "due" }],
					create: "New issue",
					outcomes,
				},
				onEmit: {
					RequestedEdit: (edit) => Message.RequestedEditIssue(edit),
					RequestedReorder: () => undefined,
					RequestedCreate: () => undefined,
					RequestedOpen: () => undefined,
					RequestedAction: () => undefined,
					Selected: () => undefined,
				},
			}),
		),
})
