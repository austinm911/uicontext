import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Style, sx } from "./Sx.ts"
import { color, font, radius, space } from "./tokens.stylex.ts"

const styles = stylex.create({
	field: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { fontWeight: 600, fontSize: font.base },
	description: { margin: 0, color: color.muted, fontSize: font.sm, overflowWrap: "anywhere" },
	error: { margin: 0, color: color.danger, fontSize: font.sm, overflowWrap: "anywhere" },
	empty: { position: "absolute", margin: 0, width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" },
	control: {
		boxSizing: "border-box",
		inlineSize: "100%",
		minInlineSize: 0,
		minBlockSize: 36,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: { default: color.controlLine, ':is([aria-invalid="true"])': color.danger },
		borderRadius: radius.md,
		backgroundColor: color.raised,
		color: color.fg,
		fontFamily: "inherit",
		fontSize: { default: font.base, "@media (pointer: coarse)": "1rem" },
		lineHeight: 1.5,
		paddingBlock: space.xs,
		paddingInline: space.lg,
		outline: { default: null, ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 2,
		opacity: { default: 1, ":disabled": 0.6 },
		"::placeholder": { color: color.faint },
	},
	textarea: { minBlockSize: 80, resize: "vertical" },
})

interface ControlOptions {
	readonly invalid?: boolean
	readonly style?: Style
}

const controlAttrs = ({ invalid, style }: ControlOptions, variant?: Style) => ({
	...sx(styles.control, variant, style),
	"aria-invalid": invalid === true ? ("true" as const) : undefined,
})

export const Input = <M>(h: Pick<Html.H<M>, "input">, options: ControlOptions = {}) =>
	h.input.attrs(controlAttrs(options))

export const Select = <M>(h: Pick<Html.H<M>, "select">, options: ControlOptions = {}) =>
	h.select.attrs(controlAttrs(options))

export const Textarea = <M>(h: Pick<Html.H<M>, "textarea">, options: ControlOptions = {}) =>
	h.textarea.attrs(controlAttrs(options, styles.textarea))

interface FieldOptions {
	readonly id: string
	readonly label: string
	readonly description?: string
	readonly error?: string
	readonly style?: Style
}

interface FieldControlAttrs {
	readonly id: string
	readonly "aria-describedby": string | undefined
	readonly "aria-invalid": "true" | undefined
}

/** Pass the field's attributes to the native control to connect its label, hint and error. */
export const FormField = <M, C extends View.Input<M, unknown>>(
	h: Pick<Html.H<M>, "div" | "label" | "p">,
	{ id, label, description, error, style }: FieldOptions,
	control: (attrs: FieldControlAttrs) => C,
) => {
	const descriptionId = description ? `${id}-description` : undefined
	const errorId = error ? `${id}-error` : undefined
	const describedBy = [descriptionId, errorId].filter(Boolean).join(" ")
	return h.div.attrs(sx(styles.field, style)).children(
		h.label.attrs({ for: id, ...sx(styles.label) }).children(label),
		control({
			id,
			"aria-describedby": describedBy || undefined,
			"aria-invalid": errorId === undefined ? undefined : "true",
		}),
		descriptionId === undefined
			? null
			: h.p.attrs({ id: descriptionId, ...sx(styles.description) }).children(description),
		h.p.attrs({
			id: `${id}-error`,
			role: "status",
			...sx(errorId === undefined ? styles.empty : styles.error),
		}).children(error),
	)
}
