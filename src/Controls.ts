import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "./Sx.ts"
import { color, font, motion, radius, space } from "./tokens.stylex.ts"

// Buttons, text fields and small controls, as styles to spread with `sx` on native elements.

export const button = stylex.create({
	base: {
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		gap: space.sm,
		height: 32,
		paddingInline: space.lg,
		borderRadius: radius.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: "transparent",
		fontFamily: "inherit",
		fontSize: font.base,
		fontWeight: 500,
		cursor: "default",
		transitionProperty: "background-color, border-color, filter, opacity",
		transitionDuration: motion.fast,
		opacity: { default: 1, ":disabled": 0.5 },
		outline: { default: "none", ":focus-visible": `2px solid ${color.accent}` },
		outlineOffset: 2,
	},
	primary: {
		backgroundColor: color.accent,
		color: color.accentFg,
		filter: { default: "none", ":hover:not(:disabled)": "brightness(1.1)" },
	},
	secondary: {
		backgroundColor: { default: color.raised, ":hover": color.hover },
		borderColor: color.lineStrong,
		color: color.fg,
	},
	ghost: {
		backgroundColor: { default: "transparent", ":hover": color.hover },
		color: { default: color.muted, ":hover": color.fg },
	},
	icon: { width: 28, height: 28, paddingInline: 0 },
	full: { width: "100%" },
})

export const field = stylex.create({
	label: { display: "flex", flexDirection: "column", gap: space.sm, fontSize: font.sm, color: color.muted },
	input: {
		boxSizing: "border-box",
		height: 36,
		paddingInline: space.lg,
		borderRadius: radius.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.lineStrong,
		backgroundColor: color.raised,
		color: color.fg,
		fontFamily: "inherit",
		fontSize: font.base,
		outline: { default: null, ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 2,
		"::placeholder": { color: color.faint },
	},
	bare: {
		flexGrow: 1,
		height: 28,
		borderWidth: 0,
		padding: 0,
		backgroundColor: "transparent",
		color: color.fg,
		fontFamily: "inherit",
		fontSize: font.base,
		outline: { default: null, ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 2,
		"::placeholder": { color: color.faint },
	},
	error: { margin: 0, fontSize: font.sm, color: color.danger },
	hint: { fontSize: font.sm, color: color.faint },
})

/** A label above its control. */
export const Field = <M, C extends View.Children<M>>(
	h: Html.H<M>,
	options: { readonly label: string; readonly children: C },
) => h.label.attrs(sx(field.label)).children(options.label, options.children)
