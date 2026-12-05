import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ModelPicker } from "../../../../src/chat/ModelPicker.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { chatModels } from "../_shared/ai-chat.ts"

export const example = {
	title: "Pick the model for this chat",
	description: "Type to search by name or by what a model does (“fast”, “vision”). Atlas Vision needs another plan, so it can't be picked.",
	order: 1,
}

const Message = UiSchema.TaggedEnum({ PickedModel: { model: Schema.String }, SavedDefault: { model: Schema.String } })

const styles = stylex.create({
	frame: { display: "grid", gap: space.md, justifyItems: "start" },
	note: { margin: 0, color: color.muted, fontSize: font.sm },
})

export const ModelPickerDemo = Html.component({
	name: "ModelPickerDemo",
	model: Schema.Struct({ model: Schema.String, fallback: Schema.String }),
	message: Message,
}).make({
	init: () => ({ model: "quill-4", fallback: "quill-4" }),
	update: {
		PickedModel: ($, { model }) => $.evolve({ model }),
		SavedDefault: ($, { model }) => $.evolve({ fallback: model }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			ModelPicker(h, {
				props: { models: chatModels, value: model.model, defaultModel: model.fallback },
				onEmit: { RequestedChange: ({ model: picked }) => Message.PickedModel({ model: picked }), RequestedDefault: ({ model: picked }) => Message.SavedDefault({ model: picked }) },
			}),
			h.p.attrs(sx(styles.note)).children(`New chats start with ${chatModels.find((m) => m.id === model.fallback)?.name ?? "—"}.`),
		),
})
