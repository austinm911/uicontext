import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Switch } from "../../../../src/Switch.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.md, justifyItems: "start" },
	note: { margin: 0, fontSize: font.sm, color: color.muted, minBlockSize: "1.4em" },
	error: { color: color.danger },
})

const Message = UiSchema.TaggedEnum({
	ToggledPublic: { checked: Schema.Boolean },
	SucceededSavePublic: {},
	FailedSavePublic: { reason: Schema.String },
})

// stands in for the server: turning the page public is refused, to show the rollback
const SavePublic = Command.make("Example.SavePublic", { args: { checked: Schema.Boolean } }, ({ checked }) =>
	Effect.sleep("700 millis").pipe(
		Effect.as(checked ? Message.FailedSavePublic({ reason: "Only workspace owners can publish pages." }) : Message.SucceededSavePublic()),
	))

export const PublishSwitch = Html.component({
	name: "PublishSwitch",
	// `saved` is what the server holds; `shown` is what the switch shows while a save runs
	model: Schema.Struct({ saved: Schema.Boolean, shown: Schema.Boolean, saving: Schema.Boolean, error: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ saved: false, shown: false, saving: false, error: null }),
	update: {
		// optimistic: the switch moves at once, and goes back if the save is refused
		ToggledPublic: ($, { checked }) =>
			$.model.saving ? $.model : $.evolve({ shown: checked, saving: true, error: null }).run(SavePublic.make({ checked })),
		SucceededSavePublic: ($) => $.evolve({ saved: $.model.shown, saving: false }),
		FailedSavePublic: ($, { reason }) => $.evolve({ shown: $.model.saved, saving: false, error: reason }),
	},
	view: (h, { shown, saving, error }) =>
		h.div.attrs(sx(styles.stack)).children(
			Switch(h, { checked: shown, readOnly: saving, label: "Share to the web", onToggle: (checked) => Message.ToggledPublic({ checked }) }),
			h.p.attrs({ role: "status", ...sx(styles.note, error !== null && styles.error) }).children(
				error ?? (saving ? "Saving…" : shown ? "Anyone with the link can view." : "Only members can view."),
			),
		),
})

export const example = {
	title: "Saving, and a refused change",
	description: "The switch moves at once and is read-only while the save runs. When the server refuses, it moves back and says why.",
	order: 1,
}
