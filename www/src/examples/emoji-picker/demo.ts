import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { EmojiPicker } from "../../../../src/kit/Emoji.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, elevation, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	frame: { display: "grid", gap: space.md, justifyItems: "start" },
	panel: { borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.overlay, boxShadow: elevation.raised },
	picked: { margin: 0, fontSize: font.sm, color: color.muted, minBlockSize: 20 },
})

const Message = UiSchema.TaggedEnum({ PickedEmoji: { emoji: Schema.String, on: Schema.Boolean } })

// Type to search ("party", "ship"), or browse by category; Down moves into the grid, Enter picks the first match
export const PickAnEmoji = Html.component({
	name: "PickAnEmoji",
	model: Schema.Struct({ mine: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ mine: ["🎉"] }),
	update: {
		PickedEmoji: ($, { emoji, on }) => $.evolve({ mine: (all) => (on ? [...all, emoji] : all.filter((e) => e !== emoji)) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			h.div.attrs(sx(styles.panel)).children(EmojiPicker(h, {
				props: { mine: model.mine },
				onEmit: { RequestedChange: ({ emoji, on }) => Message.PickedEmoji({ emoji, on }) },
			})),
			h.p.attrs({ role: "status", ...sx(styles.picked) }).children(model.mine.length === 0 ? "Nothing picked" : `Yours: ${model.mine.join(" ")}`),
		),
})

export const example = { title: "Emoji picker" }
