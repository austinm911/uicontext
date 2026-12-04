import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "./Sx.ts"
import { color, corner, density, elevation, font, motion, space, stroke } from "./tokens.stylex.ts"

// Buttons, text fields and small controls, as styles to spread with `sx` on native elements.

// A native select draws its own arrow; hide it and draw a small chevron with two gradient strokes in
// the muted ink, so it follows the theme and color scheme, with room on the right so the value never
// runs under it.
const chevron =
	`linear-gradient(45deg, transparent calc(50% - .75px), ${color.muted} calc(50% - .75px), ${color.muted} calc(50% + .75px), transparent calc(50% + .75px)),
	linear-gradient(-45deg, transparent calc(50% - .75px), ${color.muted} calc(50% - .75px), ${color.muted} calc(50% + .75px), transparent calc(50% + .75px))`

export const button = stylex.create({
	base: {
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		gap: space.sm,
		height: { default: 32, "@media (pointer: coarse)": 40 },
		paddingInline: space.lg,
		borderRadius: corner.control,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: "transparent",
		fontFamily: "inherit",
		fontSize: font.base,
		fontWeight: 500,
		cursor: { default: "pointer", ":disabled": "not-allowed" },
		transitionProperty: "background-color, border-color, filter, opacity, transform",
		transitionTimingFunction: motion.easeOut,
		transitionDuration: motion.fast,
		transform: { default: null, ":active:not(:disabled)": `scale(${motion.press})` },
		opacity: { default: 1, ":disabled": 0.5 },
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 2,
	},
	// hover mixes toward the page, so it shows on a dark accent and a light one alike
	primary: {
		backgroundColor: {
			default: color.accent,
			":hover:not(:disabled)": { default: null, "@media (hover: hover) and (pointer: fine)": `color-mix(in srgb, ${color.accent} 86%, ${color.app})` },
		},
		color: color.accentFg,
	},
	secondary: {
		backgroundColor: { default: color.panel, ":hover:not(:disabled)": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		borderColor: color.lineStrong,
		color: color.fg,
		boxShadow: elevation.control,
	},
	ghost: {
		backgroundColor: { default: "transparent", ":hover:not(:disabled)": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: { default: color.muted, ":hover:not(:disabled)": { default: null, "@media (hover: hover) and (pointer: fine)": color.fg } },
	},
	icon: {
		width: { default: 28, "@media (pointer: coarse)": 40 },
		height: { default: 28, "@media (pointer: coarse)": 40 },
		paddingInline: 0,
	},
	full: { width: "100%" },
})

export const field = stylex.create({
	label: { display: "flex", flexDirection: "column", gap: space.sm, fontSize: font.sm, color: color.muted },
	input: {
		boxSizing: "border-box",
		height: { default: density.control, "@media (pointer: coarse)": 40 },
		paddingInline: space.lg,
		borderRadius: corner.control,
		borderWidth: stroke.control,
		borderStyle: "solid",
		// the same states as Input: hover, focus, invalid, then read-only and disabled on a quiet fill
		borderColor: {
			default: color.controlLine,
			':hover:not(:focus-visible, :disabled, [readonly], [aria-invalid="true"])': { default: null, "@media (hover: hover) and (pointer: fine)": `color-mix(in srgb, ${color.controlLine} 50%, ${color.fg})` },
			":focus-visible": color.fg,
			":is(:disabled, [readonly]):not(:focus-visible)": color.lineStrong,
			':is([aria-invalid="true"])': color.danger,
		},
		backgroundColor: { default: color.panel, ":is(:disabled, [readonly])": color.raised },
		color: { default: color.fg, ":disabled": color.muted },
		fontFamily: "inherit",
		fontSize: { default: font.base, "@media (pointer: coarse)": "1rem" },
		outline: { default: "none", ":focus": "2px solid transparent" },
		boxShadow: {
			default: "none",
			":focus-visible": `0 0 0 3px color-mix(in srgb, ${color.focusRing} 24%, transparent)`,
			':is([aria-invalid="true"]):focus-visible': `0 0 0 3px color-mix(in srgb, ${color.danger} 20%, transparent)`,
		},
		transitionProperty: "border-color, box-shadow, background-color",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.ease,
		appearance: { default: null, ":is(select)": "none" },
		backgroundImage: { default: null, ":is(select)": chevron },
		backgroundRepeat: "no-repeat",
		backgroundPosition: { default: "right 16px center, right 12px center", ":dir(rtl)": "left 12px center, left 16px center" },
		backgroundSize: "4px 4px",
		paddingInlineEnd: { default: null, ":is(select)": 32 },
		cursor: { default: null, ":is(select)": "pointer", ":disabled": "not-allowed" },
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
		fontSize: { default: font.base, "@media (pointer: coarse)": "1rem" },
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
	options: {
		/** The label's text. */
		readonly label: string
		/** The control it labels, such as an input with `field.input`; clicking the label focuses it. */
		readonly children: C
	},
) => h.label.attrs(sx(field.label)).children(options.label, options.children)
