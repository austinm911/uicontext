import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { AlignBar, AlignmentGrid, EffectList, InspectorSection, PaddingBox, PaintList, SizingControl, TypeControls } from "../../../../src/canvas/Inspector.ts"
import type { Paint, ShapeEffect } from "../../../../src/canvas/Scene.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner } from "../../../../src/tokens.stylex.ts"
import { germanLabel } from "../_shared/worst-data.ts"

// Twelve layers selected that differ: padding, sizing, fills and type read Mixed, nothing can be
// aligned or distributed, and the strokes they share carry long token names, an Arabic one, a
// German compound and a hidden paint. Six effects, one with huge offsets.
const styles = stylex.create({ panel: { inlineSize: "min(100%, 240px)", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, overflow: "hidden" } })

const strokes: ReadonlyArray<Paint> = [
	{ id: "s1", color: "#3D5AFE", token: "color/border/interactive/primary/hover-pressed-disabled" },
	{ id: "s2", color: "#E5484D", token: `color/${germanLabel}` },
	{ id: "s3", color: "#16181D", token: "لون/الحدود" },
	{ id: "s4", color: "#FF8A3D", opacity: 0.03 },
	{ id: "s5", color: "#FFFFFF00" },
	{ id: "s6", color: "#30A46C", visible: false },
]

const effects: ReadonlyArray<ShapeEffect> = [
	{ id: "e1", kind: "drop-shadow", x: 0, y: 1, blur: 2, spread: 0, color: "#0000000D" },
	{ id: "e2", kind: "drop-shadow", x: -12_840, y: 98_765, blur: 1_284, spread: -640, color: "#00000040" },
	{ id: "e3", kind: "inner-shadow", x: 0.25, y: -0.5, blur: 0, spread: 0, color: "#FFFFFF33" },
	{ id: "e4", kind: "blur", x: 0, y: 0, blur: 120, spread: 0, color: "#000000" },
	{ id: "e5", kind: "drop-shadow", x: 0, y: 24, blur: 64, spread: -12, color: "#1E1E1E40", visible: false },
	{ id: "e6", kind: "inner-shadow", x: 4, y: 4, blur: 8, spread: 2, color: "#3D5AFE80" },
]

const tokens = [{ name: "color/border/interactive/primary/hover-pressed-disabled", color: "#3D5AFE" }, { name: `color/${germanLabel}`, color: "#E5484D" }]

const Message = UiSchema.TaggedEnum({ OpenedPaint: { id: Schema.NullOr(Schema.String) }, Asked: {} })

export const InspectorControlsWorstCase = Html.component({
	name: "InspectorControlsWorstCase",
	model: Schema.Struct({ open: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ open: null }),
	update: {
		OpenedPaint: ($, { id }) => $.evolve({ open: id }),
		Asked: ($) => $.model,
	},
	view: (h, m) =>
		h.div.attrs(sx(styles.panel)).children(
			InspectorSection(h, { title: "Position", children: [AlignBar(h, { count: 0, onAlign: () => Message.Asked(), onDistribute: () => Message.Asked() })] }),
			InspectorSection(h, {
				title: "Auto layout",
				children: [
					SizingControl(h, { axis: "w", value: null, allow: ["fixed"], onChange: () => Message.Asked() }),
					SizingControl(h, { axis: "h", value: null, allow: ["fixed", "hug", "fill"], onChange: () => Message.Asked() }),
					AlignmentGrid(h, { x: "end", y: "end", direction: "column", disabled: true, onChange: () => Message.Asked() }),
					PaddingBox(h, { key: "padding", value: [null, 1_284, null, 0], onChange: () => Message.Asked(), onShift: () => Message.Asked() }),
				],
			}),
			PaintList(h, {
				id: "fill", title: "Fill", paints: null, open: null,
				onAdd: Message.Asked(), onRemove: () => Message.Asked(), onToggle: () => Message.Asked(), onOpen: () => Message.Asked(),
				onColor: () => Message.Asked(), onToken: () => Message.Asked(), onOpacity: () => Message.Asked(),
			}),
			PaintList(h, {
				id: "stroke", title: "Stroke", paints: strokes, open: m.open, tokens,
				onAdd: Message.Asked(), onRemove: () => Message.Asked(), onToggle: () => Message.Asked(), onOpen: (id) => Message.OpenedPaint({ id }),
				onColor: () => Message.Asked(), onToken: () => Message.Asked(), onOpacity: () => Message.Asked(),
			}),
			EffectList(h, { effects, onAdd: Message.Asked(), onRemove: () => Message.Asked(), onToggle: () => Message.Asked(), onKind: () => Message.Asked(), onField: () => Message.Asked() }),
			InspectorSection(h, {
				title: "Text",
				children: [TypeControls(h, {
					key: "type",
					value: { family: null, size: null, weight: null, lineHeight: 1.333, letterSpacing: null, align: null },
					onFamily: () => Message.Asked(), onNumber: () => Message.Asked(), onShift: () => Message.Asked(), onAlign: () => Message.Asked(),
				})],
			}),
		),
})

export const example = { title: "Worst case" }
