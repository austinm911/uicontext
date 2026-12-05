import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { FieldEditor } from "../../../../src/FieldEditor.ts"
import { Property } from "../../../../src/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { issueFields } from "../_shared/issues.ts"
import { space } from "../../../../src/tokens.stylex.ts"

// The app decides. Here it accepts changes to Status but refuses to delete it, because the team's
// board is grouped by it; the editor stays open and shows the reason.

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", gap: space.md, justifyContent: "center" },
})

const Message = UiSchema.TaggedEnum({
	ClickedEdit: { key: Schema.String },
	RequestedSave: { request: Schema.String, field: Property },
	RequestedDelete: { request: Schema.String, key: Schema.String },
	Closed: {},
})

export const ProtectedField = Html.component({
	name: "ProtectedField",
	model: Schema.Struct({ fields: Schema.Array(Property), editing: Schema.NullOr(Schema.String), outcome: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ fields: issueFields, editing: null, outcome: null }),
	update: {
		ClickedEdit: ($, { key }) => $.evolve({ editing: key, outcome: null }),
		RequestedSave: ($, { request, field }) =>
			$.evolve({
				fields: (fields) => fields.map((f) => (f.key === field.key ? field : f)),
				outcome: { _tag: "Accepted", request },
			}),
		RequestedDelete: ($, { request, key }) =>
			key === "status"
				? $.evolve({ outcome: { _tag: "Refused", request, reason: "The team board is grouped by Status, so it can't be deleted." } })
				: $.evolve({ fields: (fields) => fields.filter((f) => f.key !== key), outcome: { _tag: "Accepted", request }, editing: null }),
		Closed: ($) => $.evolve({ editing: null }),
	},
	view: (h, { fields, editing, outcome }) =>
		h.div.attrs(sx(styles.row)).children(
			Button(h, { emphasis: "outline" }).on("click", Message.ClickedEdit({ key: "status" })).children("Edit Status"),
			Button(h, { emphasis: "outline" }).on("click", Message.ClickedEdit({ key: "estimate" })).children("Edit Estimate"),
			FieldEditor(h, {
				props: { agentId: "field-editor:protected", open: editing !== null, field: fields.find((f) => f.key === editing) ?? null, fields, outcome, can: ["delete"] },
				onEmit: {
					RequestedSaveField: (e) => Message.RequestedSave(e),
					RequestedDeleteField: (e) => Message.RequestedDelete(e),
					RequestedClose: () => Message.Closed(),
				},
			}),
		),
})

export const example = {
	title: "A refused change",
	description: "Open Status and press Delete field: the app refuses, and the editor says why.",
	order: 1,
}
