import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { EmojiPicker, emojiMatches } from "../../../../src/kit/Emoji.ts"

const Message = UiSchema.TaggedEnum({ Reacted: { emoji: Schema.String, on: Schema.Boolean } })

// the reader's own reactions show chosen; picking one again takes it back
export const ReactionPicker = (h: Html.H<typeof Message.Type>, mine: ReadonlyArray<string>) =>
	EmojiPicker(h, { props: { mine }, onEmit: { RequestedChange: ({ emoji, on }) => Message.Reacted({ emoji, on }) } })

// the same names drive ":tada" in a composer
export const firstMatch = emojiMatches("tada")[0]?.emoji
