import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { type FormConfig, type Item, type Property, Value } from "../../../../src/domain/Record.ts"
import { FormView } from "../../../../src/kit/FormView.ts"

const Message = UiSchema.TaggedEnum({
	RequestedSubmit: { request: Schema.String, values: Schema.Record(Schema.String, Value) },
})

const form: FormConfig = {
	title: "Request a feature",
	fields: [{ key: "title", label: "What would help?", required: true }, { key: "priority" }],
	submitLabel: "Send request",
}

// Create the record, then answer with { _tag: "Accepted" | "Refused", request } as `outcome`.
export const FeatureRequest = (
	h: Html.H<typeof Message.Type>,
	records: ReadonlyArray<Item>,
	fields: ReadonlyArray<Property>,
	outcome: Outcome | null,
) =>
	FormView(h, {
		props: { label: "Request a feature", records, fields, view: { layout: "form", form }, outcome },
		onEmit: {
			RequestedSubmit: (response) => Message.RequestedSubmit(response),
			RequestedEdit: () => undefined,
			RequestedOpen: () => undefined,
			RequestedCreate: () => undefined,
			RequestedAction: () => undefined,
			RequestedReorder: () => undefined,
			RequestedView: () => undefined,
			Selected: () => undefined,
		},
	})
