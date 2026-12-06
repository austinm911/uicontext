import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { answerCanvas, CanvasState, canvasState } from "../../../../src/canvas/Editor.ts"
import { defaultDrawStyle } from "../../../../src/canvas/StylePanel.ts"
import { boardTools, Toolbar } from "../../../../src/canvas/Toolbar.ts"
import { CanvasTool, CanvasViewport, CanvasViewportEvents } from "../../../../src/canvas/Viewport.ts"
import { sx } from "../../../../src/Sx.ts"
import { retroBoard } from "../_shared/canvas.ts"
import { corner, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stage: { position: "relative", blockSize: 560, inlineSize: "100%", borderRadius: corner.card, overflow: "hidden" },
	dock: { position: "absolute", insetInline: 0, bottom: 12, display: "flex", justifyContent: "center", paddingInline: space.lg, pointerEvents: "none" },
})

const Message = UiSchema.TaggedEnum({ RequestedCanvas: { event: CanvasViewportEvents }, PickedTool: { tool: CanvasTool } })
const toolOf = Schema.decodeUnknownSync(CanvasTool)

// Sticky notes, ink and connectors that stay attached to what they join. Press S for a note, P to
// draw, Shift+L for an arrow, E to erase and K for the laser; the minimap jumps the view.
export const RetroBoard = Html.component({
	name: "RetroBoard",
	model: Schema.Struct({ canvas: CanvasState }),
	message: Message,
}).make({
	init: () => ({ canvas: canvasState(retroBoard) }),
	update: {
		RequestedCanvas: ($, { event }) => $.evolve({ canvas: (canvas) => answerCanvas(canvas, event, "board") }),
		PickedTool: ($, { tool }) => $.evolve({ canvas: (canvas) => ({ ...canvas, tool }) }),
	},
	view: (h, { canvas }) =>
		h.div.attrs(sx(styles.stage)).children(
			CanvasViewport(h, {
				props: { label: "Retro board", shapes: canvas.shapes, selection: canvas.selection, tool: toolOf(canvas.tool), drawStyle: defaultDrawStyle, minimap: true, agentId: "canvas-board" },
				onEmit: (event) => Message.RequestedCanvas({ event }),
			}),
			h.div.attrs(sx(styles.dock)).children(Toolbar(h, { tool: toolOf(canvas.tool), groups: boardTools, onToolChange: (tool) => Message.PickedTool({ tool }) })),
		),
})

export const example = { title: "A whiteboard", description: "Notes, ink, shapes and connectors with the board's tools, and a minimap.", order: 2, stage: "fill", uses: "style-panel toolbar" }
