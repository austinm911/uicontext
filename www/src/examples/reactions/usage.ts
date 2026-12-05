import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Reactions } from "../../../../src/kit/Reactions.ts"
import type { Reaction } from "../../../../src/kit/Reactions.ts"

const Message = UiSchema.TaggedEnum({
	ToggledReaction: { emoji: Schema.String, on: Schema.Boolean },
	ToggledPicker: { open: Schema.Boolean },
})

// update with `toggleReaction(reactions, emoji, on, me)`, then send it to your server
export const MessageReactions = (h: Html.H<typeof Message.Type>, reactions: ReadonlyArray<Reaction>, pickerOpen: boolean) =>
	Reactions(h, {
		reactions,
		onToggle: (emoji, on) => Message.ToggledReaction({ emoji, on }),
		picker: { id: "message-42-reactions", open: pickerOpen, onOpenChange: (open) => Message.ToggledPicker({ open }) },
	})
