import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Style, sx } from "./Sx.ts"

// Masonry: a wall of photos or cards of different heights, packed into columns with no gaps under
// the short ones: a moodboard, a photo library, inspiration, a recipe wall. Each item says its shape
// (`ratio`, its height over its width) and any fixed height below it, such as a two-line caption,
// and goes into the shortest column so far.
//
//   Masonry(h, { label: "Moodboard", items: photos.map((p) => ({ key: p.id, ratio: p.height / p.width, extra: 44 })),
//     item: (item, i) => PhotoCard(h, photos[i]) })
//
// The page keeps the items in their own order: Tab and a screen reader go through them as given,
// while the eye reads them across the columns. There's nothing to measure, so it renders on the
// server as it will look: 1 column under 280px of its own width, 2 to 560, 3 to 880, then 4 (or
// `maxColumns`). Items should fill the box they're given.

export interface MasonryItem {
	readonly key: string
	/** height ÷ width of the item's picture: 1.5 for a portrait 2:3 photo, 0 for none */
	readonly ratio: number
	/** px under the picture that don't grow with the width: a caption, a footer */
	readonly extra?: number
}

/** Where an item goes with `columns` columns: its column, and what's above it there. */
export interface MasonryPlace {
	readonly column: number
	/** the ratios of the items above it, summed */
	readonly ratios: number
	/** their extra px, summed */
	readonly extras: number
	/** how many are above it */
	readonly above: number
}

const GAP = 12
// a column's width while choosing the shortest: the order picked holds within a few px either way
const NOMINAL = 240

/** Puts each item, in order, in the shortest column so far. */
export const masonryLayout = (items: ReadonlyArray<MasonryItem>, columns: number) => {
	const heights = Array.from({ length: columns }, () => ({ ratios: 0, extras: 0, above: 0 }))
	const places = items.map((item): MasonryPlace => {
		let column = 0
		const height = (c: { ratios: number; extras: number; above: number }) => c.ratios * NOMINAL + c.extras + c.above * GAP
		for (let c = 1; c < columns; c++) if (height(heights[c]!) < height(heights[column]!) - 0.5) column = c
		const at = heights[column]!
		const place = { column, ...at }
		heights[column] = { ratios: at.ratios + Math.max(0, item.ratio), extras: at.extras + Math.max(0, item.extra ?? 0), above: at.above + 1 }
		return place
	})
	return { places, heights }
}

// the width of a column in a wall `n` columns across, as CSS
const columnWidth = (n: number) => `((100cqi - ${(n - 1) * GAP}px) / ${n})`

const styles = stylex.create({
	root: { containerType: "inline-size", minInlineSize: 0 },
	wall: {
		position: "relative",
		blockSize: {
			default: "var(--h1)",
			"@container (min-width: 280px)": "var(--h2, var(--h1))",
			"@container (min-width: 560px)": "var(--h3, var(--h2, var(--h1)))",
			"@container (min-width: 880px)": "var(--h4, var(--h3, var(--h2, var(--h1))))",
		},
		margin: 0,
		padding: 0,
		listStyle: "none",
	},
	item: {
		position: "absolute",
		boxSizing: "border-box",
		display: "grid",
		overflow: "hidden",
		insetInlineStart: {
			default: "0px",
			"@container (min-width: 280px)": "var(--x2, 0px)",
			"@container (min-width: 560px)": "var(--x3, var(--x2, 0px))",
			"@container (min-width: 880px)": "var(--x4, var(--x3, var(--x2, 0px)))",
		},
		insetBlockStart: {
			default: "var(--y1)",
			"@container (min-width: 280px)": "var(--y2, var(--y1))",
			"@container (min-width: 560px)": "var(--y3, var(--y2, var(--y1)))",
			"@container (min-width: 880px)": "var(--y4, var(--y3, var(--y2, var(--y1))))",
		},
		inlineSize: {
			default: "var(--w1)",
			"@container (min-width: 280px)": "var(--w2, var(--w1))",
			"@container (min-width: 560px)": "var(--w3, var(--w2, var(--w1)))",
			"@container (min-width: 880px)": "var(--w4, var(--w3, var(--w2, var(--w1))))",
		},
		blockSize: {
			default: "var(--b1)",
			"@container (min-width: 280px)": "var(--b2, var(--b1))",
			"@container (min-width: 560px)": "var(--b3, var(--b2, var(--b1)))",
			"@container (min-width: 880px)": "var(--b4, var(--b3, var(--b2, var(--b1))))",
		},
	},
})

export interface MasonryOptions<M> {
	/** What the wall holds, for screen readers: "Moodboard". */
	readonly label: string
	readonly items: ReadonlyArray<MasonryItem>
	/** Draws an item; it fills its box. */
	readonly item: (item: MasonryItem, index: number) => View.Content<M>
	/** 4 by default; fewer for wide cards. */
	readonly maxColumns?: 1 | 2 | 3 | 4
	readonly style?: Style
}

/** A wall of items of different heights, packed into columns. */
export const Masonry = <M>(h: Html.H<M>, options: MasonryOptions<M>) => {
	const max = options.maxColumns ?? 4
	const layouts = Array.from({ length: max }, (_, i) => masonryLayout(options.items, i + 1))
	const wall: Record<string, string> = {}
	layouts.forEach(({ heights }, i) => {
		const w = columnWidth(i + 1)
		wall[`--h${i + 1}`] = `max(${heights.map((c) => `calc(${c.ratios} * ${w} + ${c.extras + Math.max(0, c.above - 1) * GAP}px)`).join(", ")})`
	})
	return h.div.attrs(sx(styles.root, options.style)).children(
		h.ul
			.attrs({ "aria-label": options.label, ...sx(styles.wall) })
			.style(wall)
			.children(
				options.items.map((item, i) => {
					const vars: Record<string, string> = {}
					layouts.forEach(({ places }, n) => {
						const p = places[i]!
						const w = columnWidth(n + 1)
						const k = n + 1
						vars[`--w${k}`] = `calc${w}`
						vars[`--b${k}`] = `calc(${Math.max(0, item.ratio)} * ${w} + ${Math.max(0, item.extra ?? 0)}px)`
						vars[`--y${k}`] = `calc(${p.ratios} * ${w} + ${p.extras + p.above * GAP}px)`
						if (k > 1) vars[`--x${k}`] = `calc(${p.column} * (${w} + ${GAP}px))`
					})
					return h.li.key(item.key).attrs(sx(styles.item)).style(vars).children(options.item(item, i))
				}),
			),
	)
}

