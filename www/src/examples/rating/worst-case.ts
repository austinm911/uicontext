import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Rating, RatingDisplay, type RatingDisplayOptions } from "../../../../src/Rating.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 20rem)" },
	list: { display: "grid", gap: space.md, margin: 0, padding: 0, listStyle: "none" },
	item: { display: "grid", gap: space.xs, fontSize: font.sm, color: color.fg },
})

const scores: ReadonlyArray<{ readonly key: string; readonly name: string } & RatingDisplayOptions> = [
	{ key: "none", name: "No ratings yet", value: 0, count: 0 },
	{ key: "one", name: "One rating", value: 1, count: 1 },
	{ key: "huge", name: "Bestseller", value: 4.95, count: 1_284_093 },
	{ key: "de", name: "Deutsch", value: 3.45, count: 10_000, locale: "de-DE" },
	{ key: "ar", name: "عربي", value: 4.6, count: 1284, locale: "ar-EG" },
]

const Message = UiSchema.TaggedEnum({ Rated: { stars: Schema.NullOr(Schema.Number) } })

// ten stars with long words that change the row's width, no ratings, a million ratings, German and Arabic numbers
export const RatingWorstCase = Html.component({
	name: "RatingWorstCase",
	model: Schema.Struct({ stars: Schema.NullOr(Schema.Number) }),
	message: Message,
}).make({
	init: () => ({ stars: 9 }),
	update: { Rated: ($, { stars }) => $.evolve({ stars }) },
	view: (h, { stars }) =>
		h.div.attrs(sx(styles.wrap)).children(
			Rating(h, {
				label: "How likely are you to recommend Northwind Industries Holdings to a colleague or friend?",
				showLabel: true,
				name: "worst-rating",
				value: stars,
				max: 10,
				words: ["Not at all", "Very unlikely", "Unlikely", "Doubtful", "Unsure", "Maybe", "Probably", "Likely", "Very likely", "Extremely likely, already have"],
				clearable: true,
				onChange: (next) => Message.Rated({ stars: next }),
			}),
			h.ul.attrs(sx(styles.list)).children(
				scores.map(({ key, name, ...score }) => h.li.key(key).attrs(sx(styles.item)).children(h.span.attrs({ dir: "auto" }).children(name), RatingDisplay(h, score))),
			),
		),
})

export const example = { title: "Worst case" }
