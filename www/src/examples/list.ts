import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { List } from "../../../src/kit/List.ts"
import { Outcome } from "../../../src/domain/Outcome.ts"
import { Item, Value } from "../../../src/kit/Property.ts"
import { sx } from "../../../src/Sx.ts"
import { issueFields, issues } from "./data.ts"

const styles = stylex.create({
	frame: { blockSize: 420, inlineSize: "100%" },
})

const Message = UiSchema.TaggedEnum({
	RequestedEditIssue: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	RequestedIssueAction: { action: Schema.String, items: Schema.Array(Schema.String) },
})

export const IssueList = Html.component({
	name: "IssueList",
	model: Schema.Struct({ items: Schema.Array(Item), outcomes: Schema.Array(Outcome) }),
	message: Message,
}).make({
	init: () => ({ items: issues, outcomes: [] }),
	update: {
		RequestedEditIssue: ($, { request, item, key, value }) =>
			$.evolve({
				items: (items) => items.map((i) => (i.id === item ? { ...i, values: { ...i.values, [key]: value } } : i)),
				outcomes: (outcomes) => [...outcomes.slice(-10), { _tag: "Accepted", request }],
			}),
		RequestedIssueAction: ($, { action, items }) =>
			action === "archive" ? $.evolve({ items: (all) => all.filter((i) => !items.includes(i.id)) }) : $.model,
	},
	view: (h, { items, outcomes }) =>
		h.div.attrs(sx(styles.frame)).children(
			List(h, {
				props: {
					label: "Issues",
					items,
					properties: issueFields,
					columns: [
						{ key: "priority", at: "start", compact: true },
						{ key: "status", at: "start", compact: true },
						{ key: "labels" },
						{ key: "due" },
						{ key: "assignee", compact: true },
					],
					groupBy: "status",
					actions: [
						{ id: "archive", label: "Archive" },
						{ id: "trash", label: "Delete", tone: "danger", consequential: true },
					],
					empty: { title: "No issues", hint: "Issues you create show up here." },
					outcomes,
				},
				onEmit: {
					RequestedEdit: (edit) => Message.RequestedEditIssue(edit),
					RequestedAction: ({ action, items }) => Message.RequestedIssueAction({ action, items }),
					RequestedOpen: () => undefined,
					RequestedReorder: () => undefined,
					RequestedCreate: () => undefined,
					Selected: () => undefined,
				},
			}),
		),
})
