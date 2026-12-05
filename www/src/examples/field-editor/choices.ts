import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { Property } from "../../../../src/domain/Record.ts"
import { FieldEditor } from "../../../../src/FieldEditor.ts"
import { only } from "../../../../src/Emit.ts"

// A pipeline's Stage field, edited in place. Type a choice and press Enter for the next one; drag a
// choice by its handle, or press Alt+Up or Alt+Down, to move it; click its dot for a color. Remove a
// choice or change the kind, and the editor says what happens to deals that use it before you save.

const stage: Property = {
	key: "stage",
	label: "Stage",
	kind: "select",
	description: "Where the deal is in the pipeline",
	options: [
		{ value: "lead", label: "Lead", tone: "gray" },
		{ value: "qualified", label: "Qualified", tone: "blue" },
		{ value: "proposal", label: "Proposal", tone: "purple" },
		{ value: "won", label: "Won", tone: "green" },
		{ value: "lost", label: "Lost", tone: "red" },
	],
}

const others: ReadonlyArray<Property> = [
	{ key: "owner", label: "Owner", kind: "person" },
	{ key: "amount", label: "Amount", kind: "number", format: { style: "currency", currency: "USD" } },
]

const Message = UiSchema.TaggedEnum({
	RequestedSaveStage: { request: Schema.String, field: Property },
	RequestedCloseStage: {},
})

export const StageChoices = Html.component({
	name: "StageChoices",
	model: Schema.Struct({ field: Property, outcome: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ field: stage, outcome: null }),
	update: {
		// a real app saves the field and converts its values; this one accepts at once
		RequestedSaveStage: ($, { request, field }) =>
			$.evolve({ field, outcome: { _tag: "Accepted", request } }),
		// the editor is always shown here: closing starts it over on the saved field
		RequestedCloseStage: ($) => $.evolve({ outcome: null }),
	},
	view: (h, { field, outcome }) =>
		FieldEditor(h, {
			props: {
				agentId: "field-editor:stage",
				open: true,
				inline: true,
				field,
				fields: [field, ...others],
				outcome,
				locale: "en-US",
			},
			onEmit: only({
				RequestedSaveField: ({ request, field }) => Message.RequestedSaveStage({ request, field }),
				RequestedClose: () => Message.RequestedCloseStage(),
			}),
		}),
})

export const example = {
	title: "Choices and their colors",
	description: "Reorder, recolor, add and remove a select's choices. Removing one, or changing the kind, warns what happens to existing values.",
	order: 2,
}
