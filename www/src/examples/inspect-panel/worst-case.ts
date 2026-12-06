import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { InspectPanel } from "../../../../src/canvas/InspectPanel.ts"
import type { Shape } from "../../../../src/canvas/Scene.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longTitle } from "../_shared/worst-case.ts"

// A layer with everything set: a sentence for a name, fractional and huge numbers, four fills with
// long token names, two strokes, three shadows and a blur; a text layer in Arabic with a long font
// name; and nothing selected.
const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", alignItems: "start", gap: space.xl },
	panel: { inlineSize: "min(100%, 280px)", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card },
})

const frame: Shape = { id: "board", kind: "frame", name: "Board", x: -120_000.5, y: 48_250.25, w: 12_840, h: 9_600 }

const card: Shape = {
	id: "card", kind: "rect", name: longTitle, parent: "board",
	x: -118_764.125, y: 48_311.333, w: 10_000.667, h: 0.5, radius: 9999, opacity: 0.07, rotation: -137.5,
	fills: [
		{ id: "f1", color: "#3D5AFE", token: "color/surface/interactive/primary/hover-pressed-disabled" },
		{ id: "f2", color: "#FFFFFF80", opacity: 0.35 },
		{ id: "f3", color: "#000000", token: `color/${germanLabel}` },
		{ id: "f4", color: "#FFD166", visible: false },
	],
	strokes: [{ id: "s1", color: "#E5484D", token: "border/danger" }, { id: "s2", color: "#18181B", opacity: 0.12 }],
	strokeWidth: 1.5,
	dash: "dashed",
	effects: [
		{ id: "e1", kind: "drop-shadow", x: 0, y: 1, blur: 2, spread: 0, color: "#0000000D" },
		{ id: "e2", kind: "drop-shadow", x: 0, y: 24, blur: 64, spread: -12, color: "#1E1E1E40" },
		{ id: "e3", kind: "inner-shadow", x: 0, y: -1, blur: 0, spread: 0, color: "#FFFFFF33" },
		{ id: "e4", kind: "blur", x: 0, y: 0, blur: 120, spread: 0, color: "#000000" },
	],
	layout: { direction: "column", gap: 12.5, padding: [24, 32, 24, 32], alignX: "start", alignY: "center" },
}

const label: Shape = {
	id: "label", kind: "text", name: "عنوان البطاقة", parent: "board", x: -120_000.5, y: 48_250.25, w: 342, h: 22,
	text: "مرحبًا بك في مساحة العمل",
	fills: [{ id: "lf", color: "#18181B", token: "text/primary" }],
	font: { family: "Noto Sans Arabic UI Condensed ExtraBold Display", size: 15.5, weight: 800, lineHeight: 1.333, letterSpacing: -0.25, align: "right" },
}

const Format = Schema.Literals(["css", "jsx"])
const Which = Schema.Literals(["card", "label", "none"])
const Message = UiSchema.TaggedEnum({ PickedFormat: { which: Which, format: Format } })

const panels = [{ which: "card", shape: card }, { which: "label", shape: label }, { which: "none", shape: null }] as const

export const InspectPanelWorstCase = Html.component({
	name: "InspectPanelWorstCase",
	model: Schema.Struct({ card: Format, label: Format, none: Format }),
	message: Message,
}).make({
	init: () => ({ card: "css" as const, label: "jsx" as const, none: "css" as const }),
	update: { PickedFormat: ($, { which, format }) => $.set({ ...$.model, [which]: format }) },
	view: (h, m) =>
		h.div.attrs(sx(styles.row)).children(
			panels.map(({ which, shape }) =>
				h.div.key(which).attrs(sx(styles.panel)).children(InspectPanel(h, {
					shape, parent: frame, format: m[which],
					onFormat: (format) => Message.PickedFormat({ which, format }),
				}))),
		),
})

export const example = { title: "Worst case" }
