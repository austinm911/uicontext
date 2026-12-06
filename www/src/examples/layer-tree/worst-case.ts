import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { changeCanvas, CanvasState, canvasState } from "../../../../src/canvas/Editor.ts"
import { CanvasChange, type Shape } from "../../../../src/canvas/Scene.ts"
import { LayerTree } from "../../../../src/canvas/LayerTree.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longFile, longTitle } from "../_shared/worst-case.ts"

// A narrow panel: groups nested eight deep with the selection at the bottom, so every parent
// opens; a sentence for a name, a German compound, Arabic, Chinese, emoji and one letter; hidden and
// locked layers and a component; a frame of 500 rectangles. Beside it, a page with no layers.
const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", alignItems: "start", gap: space.xl },
	panel: { blockSize: 420, inlineSize: "min(100%, 220px)", display: "flex", flexDirection: "column", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card },
})

const box = { x: 0, y: 0, w: 100, h: 100 }

const nested: ReadonlyArray<Shape> = Array.from({ length: 8 }, (_, i) => ({
	id: `g${i}`, kind: "group" as const, name: i === 7 ? `${germanLabel}gruppe` : `Group ${i + 1}`, parent: i === 0 ? "screen" : `g${i - 1}`, ...box,
}))

const shapes: ReadonlyArray<Shape> = [
	{ id: "screen", kind: "frame", name: longTitle, ...box, w: 390, h: 844 },
	...nested,
	{ id: "deep", kind: "text", name: "x", parent: "g7", ...box, text: "x" },
	{ id: "ar", kind: "text", name: "عنوان الصفحة الرئيسية", parent: "screen", ...box, text: "مرحبًا" },
	{ id: "zh", kind: "rect", name: "按钮背景", parent: "screen", ...box, hidden: true },
	{ id: "emoji", kind: "sticky", name: "🔥🔥🔥 Ship it", parent: "screen", ...box, locked: true },
	{ id: "img", kind: "image", name: longFile, parent: "screen", ...box, hidden: true, locked: true },
	{ id: "button", kind: "component", name: "Button / Primary / Large / With icon / Disabled", ...box, x: 500 },
	{ id: "grid", kind: "frame", name: "Grid of 500", ...box, x: 700 },
	...Array.from({ length: 500 }, (_, i): Shape => ({ id: `r${i}`, kind: "rect", name: `Rectangle ${i + 1}`, parent: "grid", ...box })),
]

const Message = UiSchema.TaggedEnum({ RequestedSelect: { ids: Schema.Array(Schema.String) }, RequestedChange: { changes: Schema.Array(CanvasChange) } })

export const LayerTreeWorstCase = Html.component({
	name: "LayerTreeWorstCase",
	model: Schema.Struct({ canvas: CanvasState }),
	message: Message,
}).make({
	init: () => ({ canvas: { ...canvasState(shapes), selection: ["deep"] } }),
	update: {
		RequestedSelect: ($, { ids }) => $.evolve({ canvas: (c) => ({ ...c, selection: ids }) }),
		RequestedChange: ($, { changes }) => $.evolve({ canvas: (c) => changeCanvas(c, changes) }),
	},
	view: (h, { canvas }) =>
		h.div.attrs(sx(styles.row)).children(
			h.div.key("full").attrs(sx(styles.panel)).children(LayerTree(h, {
				key: "full",
				props: { label: "Layers", shapes: canvas.shapes, selection: canvas.selection, agentId: "layers-worst-case" },
				onEmit: { RequestedSelect: ({ ids }) => Message.RequestedSelect({ ids }), RequestedChange: ({ changes }) => Message.RequestedChange({ changes }) },
			})),
			h.div.key("empty").attrs(sx(styles.panel)).children(LayerTree(h, {
				key: "empty",
				props: { label: "Empty page", shapes: [], selection: [], readOnly: true, agentId: "layers-worst-case-empty" },
				onEmit: { RequestedSelect: ({ ids }) => Message.RequestedSelect({ ids }), RequestedChange: ({ changes }) => Message.RequestedChange({ changes }) },
			})),
		),
})

export const example = { title: "Worst case" }
