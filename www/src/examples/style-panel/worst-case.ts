import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { StylePanel, withStyle } from "../../../../src/canvas/StylePanel.ts"
import { DrawStyle } from "../../../../src/canvas/Viewport.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

// A style from an imported board, where nothing is on the palette: an off-palette ink with a
// translucent fill, a 3px line that matches no size, and a white note. Beside it, the panel with
// only the parts every shape has.
const styles = stylex.create({ row: { display: "flex", flexWrap: "wrap", alignItems: "start", gap: space.xl } })

const imported: DrawStyle = { stroke: "#123456", fill: "#12345680", strokeWidth: 3, dash: "dotted", fontSize: 13, sticky: "#FFFFFF", route: "elbow" }

const Which = Schema.Literals(["full", "bare"])
const Message = UiSchema.TaggedEnum({ PickedStyle: { which: Which, pick: Schema.Any } })

export const StylePanelWorstCase = Html.component({
	name: "StylePanelWorstCase",
	model: Schema.Struct({ full: DrawStyle, bare: DrawStyle }),
	message: Message,
}).make({
	init: () => ({ full: imported, bare: imported }),
	update: { PickedStyle: ($, { which, pick }) => $.set({ ...$.model, [which]: withStyle($.model[which], pick) }) },
	view: (h, m) =>
		h.div.attrs(sx(styles.row)).children(
			h.div.key("full").children(StylePanel(h, { value: m.full, onChange: (pick) => Message.PickedStyle({ which: "full", pick }), show: { route: true, sticky: true } })),
			h.div.key("bare").children(StylePanel(h, { value: m.bare, onChange: (pick) => Message.PickedStyle({ which: "bare", pick }) })),
		),
})

export const example = { title: "Worst case" }
