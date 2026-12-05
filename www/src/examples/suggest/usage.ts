import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Suggest, type SuggestStatus } from "../../../../src/kit/Suggest.ts"

const Message = UiSchema.TaggedEnum({
	RequestedAssignee: { value: Schema.String },
	DismissedAssignee: {},
})

export const AssigneeSuggestion = (h: Html.H<typeof Message.Type>, status: SuggestStatus) =>
	Suggest(h, {
		props: {
			id: "pay-415-assignee",
			field: "Assignee",
			value: { value: "mira", label: "Mira Patel" },
			status,
			reason: "Mira changed the invoice template on Tuesday.",
		},
		onEmit: {
			// set the assignee, then pass `status: "accepted"`
			RequestedAccept: ({ value }) => Message.RequestedAssignee({ value }),
			RequestedDismiss: () => Message.DismissedAssignee(),
			RequestedUndo: () => undefined,
			RequestedOpenWhy: () => undefined,
			RequestedAction: () => undefined,
		},
	})
