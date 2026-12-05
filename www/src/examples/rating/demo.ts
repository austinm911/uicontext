import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Rating } from "../../../../src/Rating.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	card: { display: "grid", gap: space.md, inlineSize: "min(100%, 24rem)" },
	question: { margin: 0, fontSize: font.base, fontWeight: 600, color: color.fg },
	thanks: { margin: 0, minBlockSize: "1.4em", fontSize: font.sm, color: color.muted },
})

const Message = UiSchema.TaggedEnum({ Rated: { stars: Schema.NullOr(Schema.Number) } })

// the question at the end of a support chat
export const SupportRating = Html.component({
	name: "SupportRating",
	model: Schema.Struct({ stars: Schema.NullOr(Schema.Number) }),
	message: Message,
}).make({
	init: () => ({ stars: null }),
	update: { Rated: ($, { stars }) => $.evolve({ stars }) },
	view: (h, { stars }) =>
		h.div.attrs(sx(styles.card)).children(
			h.p.attrs({ "aria-hidden": "true", ...sx(styles.question) }).children("How did Priya do?"),
			Rating(h, {
				label: "How did Priya do?",
				name: "support-rating",
				value: stars,
				words: ["Poor", "Fair", "Good", "Great", "Excellent"],
				clearable: true,
				onChange: (next) => Message.Rated({ stars: next }),
			}),
			h.p.attrs({ role: "status", ...sx(styles.thanks) }).children(stars === null ? "" : stars <= 2 ? "Sorry about that. Tell us what went wrong?" : "Thanks for letting us know."),
		),
})

export const example = { title: "After a support chat" }
