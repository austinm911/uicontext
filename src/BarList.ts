import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { formatNumber } from "./domain/Format.ts"
import { type Style, sx } from "./Sx.ts"
import { color, corner, density, font, motion, space } from "./tokens.stylex.ts"

// BarList: ranked rows, each with a bar behind it as long as its share of the largest: top pages,
// referrers, countries, products by revenue, the events a user fires most. The label and the value
// are text, so the list reads on its own; the bar is drawing only. Largest first unless `sorted`
// is false. With `href` a row is a link to its own report.
//
//   BarList(h, { label: "Top pages", items: [{ id: "/pricing", label: "/pricing", value: 4210 }, …] })
//   BarList(h, { label: "Revenue by plan", items, format: (n) => usd.format(n), share: true })

// each bar's length, a share of the longest
const share = stylex.create({ of: (share: string) => ({ transform: `scaleX(${share})` }) })

const styles = stylex.create({
	list: { display: "grid", gap: 2, margin: 0, padding: 0, listStyle: "none", minInlineSize: 0 },
	row: {
		position: "relative",
		display: "flex",
		alignItems: "center",
		gap: space.md,
		minBlockSize: `calc(${density.row} - 4px)`,
		paddingInline: space.sm,
		borderRadius: corner.tag,
		color: color.fg,
		textDecoration: "none",
		fontSize: font.sm,
		isolation: "isolate",
	},
	link: {
		backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: -2,
		transitionProperty: "background-color",
		transitionDuration: motion.fast,
	},
	coarse: { minBlockSize: { default: `calc(${density.row} - 4px)`, "@media (pointer: coarse)": density.control } },
	bar: {
		position: "absolute",
		insetBlock: 2,
		insetInlineStart: 0,
		inlineSize: "100%",
		zIndex: -1,
		borderRadius: corner.tag,
		backgroundColor: `color-mix(in srgb, ${color.accent} 14%, transparent)`,
		transformOrigin: { default: "left", ":dir(rtl)": "right" },
		transitionProperty: "transform",
		transitionDuration: { default: motion.slow, "@media (prefers-reduced-motion: reduce)": "0s" },
		transitionTimingFunction: motion.easeOut,
	},
	label: { flexGrow: 1, minInlineSize: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	// a minus sign stays before its number in a right-to-left page
	value: { flexShrink: 0, fontVariantNumeric: "tabular-nums", fontWeight: 500, unicodeBidi: "plaintext" },
	share: { flexShrink: 0, unicodeBidi: "plaintext", inlineSize: "3.2em", textAlign: "end", fontVariantNumeric: "tabular-nums", color: color.muted },
	head: { display: "flex", justifyContent: "space-between", gap: space.md, paddingInline: space.sm, paddingBlockEnd: space.xs, fontSize: font.xs, fontWeight: 500, color: color.muted },
	icon: { display: "inline-flex", flexShrink: 0 },
})

export interface BarListItem<M> {
	readonly id: string
	readonly label: string
	readonly value: number
	/** A favicon, a flag, a ColorDot before the label. */
	readonly icon?: View.Content<M>
	/** Makes the row a link to its own report. */
	readonly href?: string
}

export interface BarListOptions<M> {
	/** What's ranked: "Top pages". */
	readonly label: string
	/** The rows, in any order: the largest goes first. */
	readonly items: ReadonlyArray<BarListItem<M>>
	/** Writes a value, such as "$1.2K" or "38%". Plain numbers in the reader's format otherwise. */
	readonly format?: (value: number) => string
	/** Shows each row's share of the total after its value. */
	readonly share?: boolean
	/** Column headings over the rows: ["Page", "Views"]. */
	readonly headings?: readonly [string, string]
	/** Keeps the given order instead of putting the largest first. */
	readonly sorted?: boolean
	/** Draws only this many rows. */
	readonly limit?: number
	readonly locale?: string
	readonly style?: Style
}

/** Each row's bar length, from 0 to 1, against the largest value. */
export const barShares = (values: ReadonlyArray<number>): ReadonlyArray<number> => {
	const max = Math.max(0, ...values)
	return values.map((v) => (max <= 0 ? 0 : Math.max(0, v) / max))
}

const percent = (n: number, locale?: string) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: n < 0.1 ? 1 : 0 }).format(n)

/** Ranked rows with a bar behind each, as long as its share of the largest. */
export const BarList = <M>(h: Html.H<M>, options: BarListOptions<M>): View.Content<M> => {
	const ordered = options.sorted === false ? options.items : [...options.items].sort((a, b) => b.value - a.value)
	const rows = options.limit === undefined ? ordered : ordered.slice(0, options.limit)
	const shares = barShares(rows.map((r) => r.value))
	const total = options.items.reduce((sum, r) => sum + Math.max(0, r.value), 0)
	const format = options.format ?? ((n: number) => formatNumber(n, options.locale))
	return h.div.attrs(sx(options.style)).children(
		options.headings === undefined ? null : h.div.attrs({ "aria-hidden": "true", ...sx(styles.head) }).children(h.span.children(options.headings[0]), h.span.children(options.headings[1])),
		h.ul.attrs({ "aria-label": options.label, ...sx(styles.list) }).children(
			rows.map((row, i) => {
				const inner = [
					h.span.attrs({ "aria-hidden": "true", ...sx(styles.bar, share.of(shares[i]!.toFixed(4))) }),
					row.icon === undefined ? null : h.span.attrs({ "aria-hidden": "true", ...sx(styles.icon) }).children(row.icon),
					h.span.attrs({ dir: "auto", title: row.label, ...sx(styles.label) }).children(row.label),
					h.span.attrs(sx(styles.value)).children(format(row.value)),
					options.share === true ? h.span.attrs(sx(styles.share)).children(percent(total === 0 ? 0 : Math.max(0, row.value) / total, options.locale)) : null,
				]
				return h.li.key(row.id).children(
					row.href === undefined
						? h.div.attrs(sx(styles.row)).children(...inner)
						: h.a.attrs({ href: row.href, ...sx(styles.row, styles.link, styles.coarse) }).children(...inner),
				)
			}),
		),
	)
}
