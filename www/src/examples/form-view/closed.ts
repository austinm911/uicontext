import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { FormConfig } from "../../../../src/domain/Record.ts"
import { FormView } from "../../../../src/kit/FormView.ts"
import { issueFields, issues } from "../_shared/issues.ts"

// `closed` stops a form taking responses and tells visitors why, without taking it down.

const form: FormConfig = {
	title: "Beta sign-up",
	description: "Try the new triage view before everyone else.",
	fields: [{ key: "title", label: "Your team's name", required: true }],
	closed: "The beta is full. Sign-ups open again in January.",
}

export const ClosedForm = Html.component({
	name: "ClosedForm",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		FormView(h, {
			props: { label: "Beta sign-up", records: issues, fields: issueFields, view: { layout: "form", form } },
			onEmit: {
				RequestedSubmit: () => undefined,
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
	title: "Closed",
	description: "A form that takes no responses for now, with the reason in place of its questions.",
	order: 3,
}
