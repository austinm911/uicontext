import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { AspectImage } from "../../../../src/AspectRatio.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { picture } from "../_shared/pictures.ts"

const styles = stylex.create({
	grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(9rem, 1fr))", gap: space.lg, inlineSize: "min(100%, 40rem)", margin: 0, padding: 0, listStyle: "none" },
	item: { display: "grid", gap: space.sm },
	name: { fontSize: font.sm, fontWeight: 500, color: color.fg, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	price: { fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums" },
})

const products = [
	{ name: "Linen apron, oat", price: "$48", photo: picture(800, 1000, 0) },
	{ name: "Stoneware mug", price: "$22", photo: picture(1200, 800, 1) },
	{ name: "Walnut serving board", price: "$64", photo: "" },
	{ name: "Cast iron grill pan", price: "$85", photo: picture(1000, 1000, 3) },
]

// a shop's product grid: photos of any shape cropped to the same square, and one still missing
export const ProductGrid = <M>(h: Html.H<M>) =>
	h.ul.attrs(sx(styles.grid)).children(
		products.map((p) =>
			h.li.key(p.name).attrs(sx(styles.item)).children(
				AspectImage(h, { ratio: "1", src: p.photo, alt: p.name, shape: "rounded" }),
				h.span.attrs(sx(styles.name)).children(p.name),
				h.span.attrs(sx(styles.price)).children(p.price),
			)),
	)

export const example = { title: "Product photos, all square" }
