import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Outcome } from "../../../src/domain/Outcome.ts"
import { Item, Sort, Value } from "../../../src/kit/Property.ts"
import { Table } from "../../../src/kit/Table.ts"
import { sx } from "../../../src/Sx.ts"
import { issueFields, issues } from "./data.ts"

const styles = stylex.create({
	frame: { blockSize: 400, inlineSize: "100%" },
})

const Message = UiSchema.TaggedEnum({
	RequestedEditIssue: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	RequestedSortIssues: { sort: Schema.NullOr(Sort) },
})

export const IssueGrid = Html.component({
	name: "IssueGrid",
	model: Schema.Struct({ items: Schema.Array(Item), outcomes: Schema.Array(Outcome), sort: Schema.NullOr(Sort) }),
	message: Message,
}).make({
	init: () => ({ items: issues, outcomes: [], sort: null }),
	update: {
		RequestedEditIssue: ($, { request, item, key, value }) => {
			// the app's rules decide; this one refuses a negative estimate
			if (key === "estimate" && typeof value === "number" && value < 0) {
				return $.evolve({ outcomes: (o) => [...o.slice(-10), { _tag: "Refused", request, reason: "An estimate can't be negative." }] })
			}
			return $.evolve({
				items: (items) =>
					items.map((i) => (i.id !== item ? i : key === "title" ? { ...i, title: String(value) } : { ...i, values: { ...i.values, [key]: value } })),
				outcomes: (o) => [...o.slice(-10), { _tag: "Accepted", request }],
			})
		},
		RequestedSortIssues: ($, { sort }) => $.evolve({ sort }),
	},
	view: (h, { items, outcomes, sort }) =>
		h.div.attrs(sx(styles.frame)).children(
			Table(h, {
				props: {
					label: "Issues",
					items,
					properties: issueFields,
					title: { label: "Issue", editable: true, width: 300 },
					sort,
					resizable: true,
					create: "New issue",
					outcomes,
				},
				onEmit: {
					RequestedEdit: (edit) => Message.RequestedEditIssue(edit),
					RequestedSort: ({ sort }) => Message.RequestedSortIssues({ sort }),
					RequestedOpen: () => undefined,
					RequestedAction: () => undefined,
					RequestedCreate: () => undefined,
					RequestedCellAction: () => undefined,
					ResizedColumn: () => undefined,
					RequestedAddColumn: () => undefined,
					RequestedColumnAction: () => undefined,
					Selected: () => undefined,
				},
			}),
		),
})
