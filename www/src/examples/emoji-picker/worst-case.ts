import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { EMOJI, EmojiPanel, EmojiPicker } from "../../../../src/Emoji.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, elevation, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	frame: { display: "flex", flexWrap: "wrap", gap: space.xl, alignItems: "start" },
	column: { display: "grid", gap: space.sm, justifyItems: "start" },
	panel: { borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.overlay, boxShadow: elevation.raised },
	label: { margin: 0, fontSize: font.sm, color: color.muted },
})

const Message = UiSchema.TaggedEnum({ PickedEmoji: { emoji: Schema.String, on: Schema.Boolean } })

// every emoji already yours, so each one shows pressed; and a search with nowhere to break that
// matches nothing
export const EmojiPickerWorstCase = Html.component({
	name: "EmojiPickerWorstCase",
	model: Schema.Struct({ mine: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ mine: EMOJI.map((e) => e.emoji) }),
	update: {
		PickedEmoji: ($, { emoji, on }) => $.evolve({ mine: (all) => (on ? [...all, emoji] : all.filter((e) => e !== emoji)) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			h.div.attrs(sx(styles.column)).children(
				h.p.attrs(sx(styles.label)).children(`All ${model.mine.length.toLocaleString("en-US")} already yours`),
				h.div.attrs(sx(styles.panel)).children(EmojiPicker(h, {
					props: { mine: model.mine },
					onEmit: { RequestedChange: ({ emoji, on }) => Message.PickedEmoji({ emoji, on }) },
				})),
			),
			h.div.attrs(sx(styles.column)).children(
				h.p.attrs(sx(styles.label)).children("No match"),
				h.div.attrs(sx(styles.panel)).children(EmojiPanel(h, {
					query: "Benachrichtigungseinstellungenfürdasgesamteunternehmen",
					category: "frequent",
					search: (input) => input,
					tab: (button) => button,
					choice: (button) => button,
				})),
			),
		),
})

export const example = { title: "Worst case" }
