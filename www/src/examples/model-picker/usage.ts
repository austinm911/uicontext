import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { ModelPicker } from "../../../../src/chat/ModelPicker.ts"
import type { ChatModel } from "../../../../src/domain/Chat.ts"

const Message = UiSchema.TaggedEnum({ PickedModel: { model: Schema.String }, SavedDefaultModel: { model: Schema.String } })

// the chat owns its model; the account owns the default for new chats
export const ChatModelPicker = (h: Html.H<typeof Message.Type>, models: ReadonlyArray<ChatModel>, chat: string, fallback: string) =>
	ModelPicker(h, {
		props: { models, value: chat, defaultModel: fallback },
		onEmit: {
			RequestedChange: ({ model }) => Message.PickedModel({ model }),
			RequestedDefault: ({ model }) => Message.SavedDefaultModel({ model }),
		},
	})
