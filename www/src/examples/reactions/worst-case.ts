import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Reaction, Reactions, toggleReaction } from "../../../../src/Reactions.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { aleksandra, worstActors } from "../_shared/worst-case.ts"

const styles = stylex.create({
	frame: { display: "grid", gap: space.md, inlineSize: "min(100%, 30rem)" },
})

const names = worstActors.map((a) => a.name)
const more = ["😀", "😂", "🥲", "😍", "🤔", "😴", "🤯", "🥳", "😎", "🤝", "💯", "🔥", "✅", "❌", "⭐", "🍕", "☕", "🐛", "📌", "🧵"]

// counts of 1, 99, 1,284 and 10,000; emoji joined from several (a family, a flag, a skin tone);
// every hard name reacting; and more kinds than fit on one line
const initial: ReadonlyArray<Reaction> = [
	{ emoji: "🎉", count: 10_000, mine: true, names },
	{ emoji: "👨‍👩‍👧‍👦", count: 1284, mine: false, names },
	{ emoji: "🇸🇦", count: 99, mine: false, names: ["عبد الرحمن بن عبد العزيز"] },
	{ emoji: "👍🏽", count: 1, mine: false, names: ["J"] },
	...more.map((emoji, i): Reaction => ({ emoji, count: i + 2, mine: false, names: names.slice(0, (i % names.length) + 1) })),
]

const Message = UiSchema.TaggedEnum({
	ToggledReaction: { emoji: Schema.String, on: Schema.Boolean },
	ToggledReactionPicker: { open: Schema.Boolean },
})

export const ReactionsWorstCase = Html.component({
	name: "ReactionsWorstCase",
	model: Schema.Struct({ reactions: Schema.Array(Reaction), picker: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ reactions: initial, picker: false }),
	update: {
		ToggledReaction: ($, { emoji, on }) => $.evolve({ reactions: (all) => toggleReaction(all, emoji, on, aleksandra.name), picker: false }),
		ToggledReactionPicker: ($, { open }) => $.evolve({ picker: open }),
	},
	view: (h, { reactions, picker }) =>
		h.div.attrs(sx(styles.frame)).children(
			Reactions(h, {
				reactions,
				onToggle: (emoji, on) => Message.ToggledReaction({ emoji, on }),
				picker: { id: "worst-reactions", open: picker, onOpenChange: (open) => Message.ToggledReactionPicker({ open }) },
			}),
		),
})

export const example = { title: "Worst case" }
