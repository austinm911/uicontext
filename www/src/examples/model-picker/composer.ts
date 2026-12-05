import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ModelPicker } from "../../../../src/chat/ModelPicker.ts"
import { Composer } from "../../../../src/kit/Composer.ts"
import { sx } from "../../../../src/Sx.ts"
import { chatModels } from "../_shared/ai-chat.ts"

export const example = {
	title: "In the composer",
	description: "The composer's tools slot holds the picker beside the attach button; the list opens upward from the bottom of the screen.",
	order: 2,
	uses: "composer",
}

const Message = UiSchema.TaggedEnum({ PickedModel: { model: Schema.String } })

const styles = stylex.create({ frame: { inlineSize: "min(100%, 40rem)", paddingTop: "16rem" } })

export const ComposerModelPicker = Html.component({
	name: "ComposerModelPicker",
	model: Schema.Struct({ model: Schema.String }),
	message: Message,
}).make({
	init: () => ({ model: "ember-pro" }),
	update: { PickedModel: ($, { model }) => $.evolve({ model }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			Composer(h, {
				props: { label: "Message the assistant", placeholder: "Ask anything", attachments: true, hints: false },
				onEmit: { RequestedSend: () => undefined, RequestedAttach: () => undefined, RequestedStop: () => undefined, RequestedSchedule: () => undefined, RequestedPickShortcut: () => undefined, RequestedEditLast: () => undefined, RequestedDraft: () => undefined },
				slots: {
					tools: ModelPicker(h, {
						props: { models: chatModels, value: model.model, side: "top" },
						onEmit: { RequestedChange: ({ model: picked }) => Message.PickedModel({ model: picked }), RequestedDefault: () => undefined },
					}),
				},
			}),
		),
})
