import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Detail } from "../../../src/kit/Detail.ts"
import { Outcome } from "../../../src/domain/Outcome.ts"
import { Item, Value } from "../../../src/kit/Property.ts"
import { sx } from "../../../src/Sx.ts"
import { color } from "../../../src/tokens.stylex.ts"
import { issueFields, issues } from "./data.ts"

const styles = stylex.create({
	frame: { inlineSize: "100%" },
	body: { margin: 0, color: color.muted, lineHeight: 1.6 },
})

const Message = UiSchema.TaggedEnum({
	RequestedEditIssue: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
})

export const IssueDetail = Html.component({
	name: "IssueDetail",
	model: Schema.Struct({ item: Item, outcomes: Schema.Array(Outcome) }),
	message: Message,
}).make({
	init: () => ({ item: issues[0]!, outcomes: [] }),
	update: {
		RequestedEditIssue: ($, { request, key, value }) =>
			$.evolve({
				item: (item) => (key === "title" ? { ...item, title: String(value) } : { ...item, values: { ...item.values, [key]: value } }),
				outcomes: (o) => [...o.slice(-10), { _tag: "Accepted", request }],
			}),
	},
	view: (h, { item, outcomes }) =>
		h.div.attrs(sx(styles.frame)).children(
			Detail(h, {
				props: {
					item,
					properties: issueFields,
					titleEditable: true,
					trail: ["Engineering", item.prefix ?? item.id],
					actions: [{ id: "archive", label: "Archive" }],
					outcomes,
				},
				onEmit: {
					RequestedEdit: (edit) => Message.RequestedEditIssue(edit),
					RequestedAction: () => undefined,
				},
				slots: {
					body: h.p.attrs(sx(styles.body)).children(
						"Sign-in links last 10 minutes, but the mail queue can take up to 14 at peak. Raise the lifetime to 30 minutes and add a test for a slow queue.",
					),
				},
			}),
		),
})
