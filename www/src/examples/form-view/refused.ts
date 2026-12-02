import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import type { FormConfig } from "../../../../src/domain/Record.ts"
import { FormView } from "../../../../src/kit/FormView.ts"
import { Value } from "../../../../src/kit/Property.ts"
import { issueFields, issues } from "../_shared/issues.ts"

// The app can turn a response down. The form keeps every answer, shows the reason, and lets the
// person fix it and send again. This one refuses due dates in the past.

const form: FormConfig = {
	title: "Book a fix",
	description: "Ask the support team to fix something by a date.",
	fields: [
		{ key: "title", label: "What needs fixing?", required: true },
		{ key: "customer", label: "For which customer?", required: true },
		{ key: "due", label: "Needed by", required: true, help: "Pick a date after today." },
	],
	submitLabel: "Book it",
	success: "Booked. The support team will confirm the date within a day.",
}

const Message = UiSchema.TaggedEnum({
	RequestedSubmit: { request: Schema.String, values: Schema.Record(Schema.String, Value) },
})

const today = () => new Date().toISOString().slice(0, 10)

export const BookAFix = Html.component({
	name: "BookAFix",
	model: Schema.Struct({ outcome: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ outcome: null }),
	update: {
		RequestedSubmit: ($, { request, values }) => {
			const due = values["due"]
			return typeof due === "string" && due <= today()
				? $.evolve({ outcome: { _tag: "Refused", request, reason: "That date has passed. Pick one after today." } })
				: $.evolve({ outcome: { _tag: "Accepted", request } })
		},
	},
	view: (h, { outcome }) =>
		FormView(h, {
			props: { label: "Book a fix", records: issues, fields: issueFields, view: { layout: "form", form }, outcome },
			onEmit: {
				RequestedSubmit: (e) => Message.RequestedSubmit(e),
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

export const example = {
	title: "A refused response",
	description: "Send it with a date in the past: the app refuses, and the form keeps the answers and says why.",
	order: 1,
}
