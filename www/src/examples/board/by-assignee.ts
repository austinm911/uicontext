import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { viewOf } from "../../../../src/domain/Record.ts"
import { Board } from "../../../../src/kit/Board.ts"
import { Item, Value } from "../../../../src/kit/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { applyEdit, issueFields, issues } from "../_shared/issues.ts"

// Any choice or person field can make the columns. Grouped by assignee, dragging a card hands the
// issue to someone else, and "No assignee" collects the unowned ones.

const styles = stylex.create({
	frame: { blockSize: 440, inlineSize: "100%" },
})

const Message = UiSchema.TaggedEnum({
	RequestedEditIssue: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
})

export const WorkloadBoard = Html.component({
	name: "WorkloadBoard",
	model: Schema.Struct({ records: Schema.Array(Item), outcomes: Schema.Array(Outcome) }),
	message: Message,
}).make({
	init: () => ({ records: issues.filter((issue) => issue.values["status"] !== "done"), outcomes: [] }),
	update: {
		RequestedEditIssue: ($, { request, item, key, value }) =>
			$.evolve({
				records: (records) => records.map((r) => (r.id === item ? applyEdit(r, key, value) : r)),
				outcomes: (outcomes) => [...outcomes.slice(-10), { _tag: "Accepted", request }],
			}),
	},
	view: (h, { records, outcomes }) =>
		h.div.attrs(sx(styles.frame)).children(
			Board(h, {
				props: {
					label: "Open issues by assignee",
					records,
					fields: issueFields,
					view: viewOf({ groupBy: "assignee", sort: [{ key: "priority", direction: "asc" }] }, "board"),
					card: [{ key: "status", compact: true }, { key: "priority", compact: true }, { key: "estimate" }],
					showEmptyGroup: true,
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
	title: "By assignee",
	description: "Columns from a person field. Drag a card to reassign the issue.",
	order: 1,
	stage: "fill",
}
