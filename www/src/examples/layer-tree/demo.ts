import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { changeCanvas, CanvasState, canvasState } from "../../../../src/canvas/Editor.ts"
import { CanvasChange } from "../../../../src/canvas/Scene.ts"
import { LayerTree } from "../../../../src/canvas/LayerTree.ts"
import { sx } from "../../../../src/Sx.ts"
import { habitScreens } from "../_shared/canvas.ts"
import { corner } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ panel: { blockSize: 420, inlineSize: "min(100%, 260px)", display: "flex", flexDirection: "column", borderWidth: 1, borderStyle: "solid", borderColor: "light-dark(#ececef, #232327)", borderRadius: corner.card } })

const Message = UiSchema.TaggedEnum({ RequestedSelect: { ids: Schema.Array(Schema.String) }, RequestedChange: { changes: Schema.Array(CanvasChange) } })

// Click, Shift-click and Mod-click select; double-click or F2 renames; drag a row onto another to
// move it before, after or inside; hover shows hide and lock.
export const ScreenLayers = Html.component({
	name: "ScreenLayers",
	model: Schema.Struct({ canvas: CanvasState }),
	message: Message,
}).make({
	init: () => ({ canvas: { ...canvasState(habitScreens), selection: ["home-card-2"] } }),
	update: {
		RequestedSelect: ($, { ids }) => $.evolve({ canvas: (c) => ({ ...c, selection: ids }) }),
		RequestedChange: ($, { changes }) => $.evolve({ canvas: (c) => changeCanvas(c, changes) }),
	},
	view: (h, { canvas }) =>
		h.div.attrs(sx(styles.panel)).children(LayerTree(h, {
			props: { label: "Layers", shapes: canvas.shapes, selection: canvas.selection, agentId: "layers-demo" },
			onEmit: { RequestedSelect: ({ ids }) => Message.RequestedSelect({ ids }), RequestedChange: ({ changes }) => Message.RequestedChange({ changes }) },
		})),
})

export const example = { title: "Screens and their layers", description: "The selection opens its parents; hide, lock, rename and drag to reorder." }
