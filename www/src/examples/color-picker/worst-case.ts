import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ColorPicker, type ColorSwatch } from "../../../../src/canvas/ColorPicker.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel } from "../_shared/worst-data.ts"

// A fully transparent color picked from a token deep in a list of 240, with long, Arabic, Chinese
// and unbroken names, and 64 document colors. Beside it, a value that isn't a color, with no
// alpha, no swatches and no tokens.
const styles = stylex.create({ row: { display: "flex", flexWrap: "wrap", alignItems: "start", gap: space.xl } })

const hex = (n: number) => `#${(((n * 2_654_435_761) >>> 0) & 0xffffff).toString(16).padStart(6, "0").toUpperCase()}`

const swatches: ReadonlyArray<ColorSwatch> = Array.from({ length: 64 }, (_, i) => ({ name: `Document color ${i + 1}`, color: hex(i + 1) }))

const tokens: ReadonlyArray<ColorSwatch> = [
	{ name: "color/surface/interactive/primary/hover-pressed-disabled-on-dark-background", color: "#3D5AFE" },
	{ name: `color/${germanLabel}hintergrund`, color: "#F4F5F7" },
	{ name: "لون/الخلفية/الأساسي", color: "#16181D" },
	{ name: "颜色/强调", color: "#FF8A3D" },
	{ name: "c", color: "#000000" },
	...Array.from({ length: 234 }, (_, i) => ({ name: `color/palette/${i + 1}`, color: hex(i + 100) })),
	{ name: "color/overlay/transparent", color: "#FF8A3D00" },
]

const Message = UiSchema.TaggedEnum({ RequestedColor: { which: Schema.Literals(["full", "bare"]), color: Schema.String, token: Schema.NullOr(Schema.String) } })

export const ColorPickerWorstCase = Html.component({
	name: "ColorPickerWorstCase",
	model: Schema.Struct({ full: Schema.String, token: Schema.NullOr(Schema.String), bare: Schema.String }),
	message: Message,
}).make({
	init: () => ({ full: "#FF8A3D00", token: "color/overlay/transparent", bare: "var(--brand)" }),
	update: {
		RequestedColor: ($, { which, color, token }) => which === "full" ? $.evolve({ full: color, token }) : $.evolve({ bare: color }),
	},
	view: (h, m) =>
		h.div.attrs(sx(styles.row)).children(
			ColorPicker(h, {
				key: "full",
				props: { value: m.full, token: m.token, swatches, tokens },
				onEmit: {
					RequestedColor: ({ color }) => Message.RequestedColor({ which: "full", color, token: null }),
					RequestedToken: ({ token, color }) => Message.RequestedColor({ which: "full", color, token }),
				},
			}),
			ColorPicker(h, {
				key: "bare",
				props: { value: m.bare, alpha: false },
				onEmit: {
					RequestedColor: ({ color }) => Message.RequestedColor({ which: "bare", color, token: null }),
					RequestedToken: ({ color }) => Message.RequestedColor({ which: "bare", color, token: null }),
				},
			}),
		),
})

export const example = { title: "Worst case" }
