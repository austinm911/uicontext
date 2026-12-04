import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../Sx.ts"
import { color, corner, font, motion, space, stroke } from "../../../tokens.stylex.ts"
import { colorAvailable, sizeAvailable } from "../domain/Shop.ts"
import type { Product } from "../domain/Store.ts"
import { Dot, srOnly } from "./Bits.ts"

// Color and size, as native radio groups: arrow keys, Tab and screen readers work as they do for
// any radio group, and the page renders on the server without script. A choice with nothing left
// stays pickable, struck through and marked "sold out", so the shopper can see the color they
// wanted and why Add is off; a size that isn't made in the chosen color isn't offered at all.

const styles = stylex.create({
	group: { borderWidth: 0, margin: 0, padding: 0, minInlineSize: 0, display: "grid", gap: space.md },
	legend: { padding: 0, display: "flex", gap: space.sm, alignItems: "baseline", fontSize: font.sm, color: color.muted },
	legendValue: { color: color.fg, fontWeight: 500 },
	options: { display: "flex", flexWrap: "wrap", gap: space.sm },
	input: { position: "absolute", opacity: 0, inlineSize: 1, blockSize: 1, margin: 0, pointerEvents: "none" },
	swatch: {
		position: "relative", display: "grid", placeItems: "center", inlineSize: 40, blockSize: 40, borderRadius: corner.pill, cursor: "pointer",
		boxShadow: `inset 0 0 0 ${stroke.hairline} ${color.line}`,
		outlineWidth: 2, outlineStyle: "solid", outlineOffset: 2, outlineColor: { default: "transparent", ":has(input:focus-visible)": color.focusRing },
		transitionProperty: "transform, box-shadow", transitionDuration: motion.fast, transitionTimingFunction: motion.easeOut,
		transform: { default: null, ":active": `scale(${motion.press})` },
	},
	swatchOn: { boxShadow: `0 0 0 2px ${color.app}, 0 0 0 4px ${color.fg}` },
	fill: { inlineSize: 30, blockSize: 30, borderRadius: corner.pill, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color.fg} 14%, transparent)` },
	// a diagonal line through what's sold out
	slash: { position: "absolute", inlineSize: 34, blockSize: 2, backgroundColor: color.fg, transform: "rotate(-45deg)", borderRadius: `calc(${corner.tag} - 5px)`, boxShadow: `0 0 0 ${stroke.hairline} ${color.app}` },
	size: {
		position: "relative", display: "inline-flex", alignItems: "center", justifyContent: "center", minInlineSize: 52, blockSize: 44, paddingInline: space.lg,
		boxSizing: "border-box", borderRadius: corner.control, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: { default: color.lineStrong, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.fg } },
		backgroundColor: color.panel, color: color.fg, fontSize: font.sm, fontWeight: 500, cursor: "pointer", fontVariantNumeric: "tabular-nums",
		outlineWidth: 2, outlineStyle: "solid", outlineOffset: 2, outlineColor: { default: "transparent", ":has(input:focus-visible)": color.focusRing },
		transitionProperty: "border-color, background-color, color, transform", transitionDuration: motion.fast, transitionTimingFunction: motion.easeOut,
		transform: { default: null, ":active": `scale(${motion.press})` },
	},
	sizeOn: { borderColor: { default: color.fg, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.fg } }, backgroundColor: color.fg, color: color.panel },
	sizeOut: { color: color.faint, textDecorationLine: "line-through", backgroundColor: color.raised, borderStyle: "dashed" },
	sizeOutOn: { color: color.panel, backgroundColor: color.muted, borderStyle: "solid", borderColor: { default: color.muted, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.muted } } },
	note: { margin: 0, fontSize: font.sm, color: color.danger },
})

export interface PickerOptions<M> {
	/** names the radio groups; unique on the page */
	readonly id: string
	readonly product: Product
	readonly size: string | null
	readonly color: string | null
	readonly onSize: (size: string) => M
	readonly onColor: (color: string) => M
	/** the shopper pressed Add without a size */
	readonly missingSize?: boolean
}

export const VariantPicker = <M>(h: Html.H<M>, options: PickerOptions<M>) => {
	const { product, id } = options
	const colorOut = options.color !== null && !colorAvailable(product, options.color, null)
	const offeredSizes = product.sizes.filter((s) => options.color === null || product.colors.length === 0 || product.variants.some((v) => v.offered && v.size === s && v.color === options.color))
	const showSizes = product.sizes.length > 1 || (product.sizes.length === 1 && product.sizes[0] !== "One size")
	return [
		product.colors.length > 1 && h.fieldset.key("color").attrs(sx(styles.group)).children(
			h.legend.attrs(sx(styles.legend)).children("Color", h.span.attrs(sx(styles.legendValue)).children(options.color === null ? "" : `${options.color}${colorOut ? " · sold out" : ""}`)),
			h.div.attrs(sx(styles.options)).children(product.colors.map((c) => {
				const out = !colorAvailable(product, c, null)
				const on = c === options.color
				return h.label.key(c).attrs({ title: out ? `${c}, sold out` : c, ...sx(styles.swatch, on && styles.swatchOn) }).children(
					h.input.attrs({ type: "radio", name: `${id}-color`, value: c, ...sx(styles.input) }).checked(on).on("change", options.onColor(c)),
					Dot(h, c, styles.fill),
					out && h.span.attrs({ "aria-hidden": "true", ...sx(styles.slash) }),
					h.span.attrs(sx(srOnly)).children(out ? `${c}, sold out` : c),
				)
			})),
		),
		showSizes && h.fieldset.key("size").attrs({ "aria-invalid": options.missingSize === true ? "true" : undefined, "aria-describedby": options.missingSize === true ? `${id}-size-note` : undefined, ...sx(styles.group) }).children(
			h.legend.attrs(sx(styles.legend)).children("Size", h.span.attrs(sx(styles.legendValue)).children(options.size ?? "")),
			h.div.attrs(sx(styles.options)).children(offeredSizes.map((s) => {
				const out = !sizeAvailable(product, s, options.color)
				const on = s === options.size
				return h.label.key(s).attrs({ title: out ? `${s}, sold out` : undefined, ...sx(styles.size, out && styles.sizeOut, on && (out ? styles.sizeOutOn : styles.sizeOn)) }).children(
					h.input.attrs({ type: "radio", name: `${id}-size`, value: s, ...sx(styles.input) }).checked(on).on("change", options.onSize(s)),
					s,
					out && h.span.attrs(sx(srOnly)).children(", sold out"),
				)
			})),
			options.missingSize === true && h.p.attrs({ id: `${id}-size-note`, role: "alert", ...sx(styles.note) }).children("Choose a size."),
		),
	]
}
