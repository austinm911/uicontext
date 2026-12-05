import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Chip, ChipList } from "../../../../src/Chip.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.sm, inlineSize: "min(100%, 30rem)" },
	title: { margin: 0, fontSize: font.sm, fontWeight: 600, color: color.fg },
})

const collections = ["Linen", "Merino wool", "Organic cotton", "Waxed canvas", "Recycled down", "Made in Portugal"]

// a shop's related collections, each a link, and a product's read-only tags
export const RelatedCollections = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		h.h3.attrs(sx(styles.title)).children("Shop by material"),
		ChipList(h, { label: "Collections" }, collections.map((c) => Chip(h, { label: c, href: `#${c.toLowerCase().replaceAll(" ", "-")}` }))),
		h.h3.attrs(sx(styles.title)).children("Care"),
		ChipList(h, { label: "Care" }, ["Machine wash cold", "Line dry", "Do not bleach"].map((c) => Chip(h, { label: c }))),
	)

export const example = { title: "Links and tags", description: "With `href` a chip is a link; with nothing to do it's a plain tag.", order: 1 }
