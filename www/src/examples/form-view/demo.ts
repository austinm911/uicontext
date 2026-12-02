import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import type { FormConfig } from "../../../../src/domain/Record.ts"
import { FormView } from "../../../../src/kit/FormView.ts"
import { Item, Value } from "../../../../src/kit/Property.ts"
import { issueFields, issues } from "../_shared/issues.ts"

// A "Report a bug" form over the issue fields. The view's form config picks the questions; Labels
// and Status are hidden, so every response arrives as a Todo bug. Each response emits RequestedSubmit
// with all its values; the app creates the issue and answers through `outcome`.

const form: FormConfig = {
	title: "Report a bug",
	description: "Tell us what broke. We triage new reports every morning.",
	fields: [
		{ key: "title", label: "What went wrong?", required: true, help: "One line, like a headline: what you did and what happened." },
		{ key: "priority", label: "How bad is it?", required: true },
		{ key: "customer", label: "Which customer hit it?", help: "Leave it empty if you found it yourself." },
		{ key: "due", label: "Needed by" },
		{ key: "labels", hidden: true },
		{ key: "status", hidden: true },
	],
	defaults: { labels: ["bug"], status: "todo" },
	submitLabel: "Send report",
	success: "Thanks, it's in the backlog. You'll get an email when someone picks it up.",
}

const Message = UiSchema.TaggedEnum({
	RequestedSubmitReport: { request: Schema.String, values: Schema.Record(Schema.String, Value) },
})

export const BugReportForm = Html.component({
	name: "BugReportForm",
	model: Schema.Struct({ records: Schema.Array(Item), outcome: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ records: issues, outcome: null }),
	update: {
		RequestedSubmitReport: ($, { request, values }) => {
			const { title, ...rest } = values
			const n = 150 + $.model.records.length
			return $.evolve({
				records: (records) => [...records, { id: `eng-${n}`, prefix: `ENG-${n}`, title: String(title ?? ""), values: rest }],
				outcome: { _tag: "Accepted", request },
			})
		},
	},
	view: (h, { records, outcome }) =>
		FormView(h, {
			props: { label: "Report a bug", records, fields: issueFields, view: { layout: "form", form }, outcome },
			onEmit: {
				RequestedSubmit: (e) => Message.RequestedSubmitReport(e),
				RequestedEdit: () => undefined,
				RequestedOpen: () => undefined,
				RequestedCreate: () => undefined,
				RequestedAction: () => undefined,
				RequestedReorder: () => undefined,
				RequestedView: () => undefined,
				Selected: () => undefined,
			},
		}),
})

export const example = { title: "Report a bug" }
