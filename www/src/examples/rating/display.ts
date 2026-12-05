import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { RatingDisplay } from "../../../../src/Rating.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	list: { display: "grid", gap: space.lg, margin: 0, padding: 0, listStyle: "none", inlineSize: "min(100%, 24rem)" },
	item: { display: "grid", gap: space.xs },
	name: { fontSize: font.base, fontWeight: 500, color: color.fg },
})

const products = [
	{ name: "Walnut desk organiser", score: 4.6, count: 1284 },
	{ name: "Linen apron, oat", score: 4.1, count: 87 },
	{ name: "Cast iron grill pan, 28 cm", score: 3.4, count: 12 },
	{ name: "Stoneware mug", score: 5, count: 1 },
]

// scores on product cards: part of a star for the fraction, and how many it's from
export const ProductScores = <M>(h: Html.H<M>) =>
	h.ul.attrs(sx(styles.list)).children(
		products.map((p) =>
			h.li.key(p.name).attrs(sx(styles.item)).children(h.span.attrs(sx(styles.name)).children(p.name), RatingDisplay(h, { value: p.score, count: p.count }))),
	)

export const example = {
	title: "Showing a score",
	description: "`RatingDisplay` draws an average, fills part of a star for the fraction, and reads as “4.6 out of 5, from 1,284 ratings”.",
	order: 1,
}
