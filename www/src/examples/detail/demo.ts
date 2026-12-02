import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { Detail } from "../../../../src/kit/Detail.ts"
import { Item, Value } from "../../../../src/kit/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { color } from "../../../../src/tokens.stylex.ts"
import { applyEdit, issueFields, issues } from "../_shared/issues.ts"

const styles = stylex.create({
	frame: { inlineSize: "100%" },
	body: { margin: 0, color: color.muted, lineHeight: 1.6 },
})

const Message = UiSchema.TaggedEnum({
	RequestedEditIssue: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
})

export const IssueDetail = Html.component({
	name: "IssueDetail",
	model: Schema.Struct({ record: Item, outcomes: Schema.Array(Outcome) }),
	message: Message,
}).make({
	init: () => ({ record: issues[0]!, outcomes: [] }),
	update: {
		RequestedEditIssue: ($, { request, key, value }) =>
			$.evolve({
				record: (record) => applyEdit(record, key, value),
				outcomes: (o) => [...o.slice(-10), { _tag: "Accepted", request }],
			}),
	},
	view: (h, { record, outcomes }) =>
		h.div.attrs(sx(styles.frame)).children(
			Detail(h, {
				props: {
					record,
					fields: issueFields,
					titleEditable: true,
					trail: ["Engineering", record.prefix ?? record.id],
					actions: [{ id: "archive", label: "Archive" }],
					outcomes,
				},
				onEmit: {
					RequestedOpen: () => undefined,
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

export const example = { title: "An issue", stage: "fill" }
