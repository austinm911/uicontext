import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { answerCanvas, CanvasState, canvasState } from "../../../../src/canvas/Editor.ts"
import { CanvasTool, CanvasViewport, CanvasViewportEvents } from "../../../../src/canvas/Viewport.ts"
import { sx } from "../../../../src/Sx.ts"
import { habitScreens } from "../_shared/canvas.ts"
import { corner } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ stage: { blockSize: 560, inlineSize: "100%", borderRadius: corner.card, overflow: "hidden" } })

const Message = UiSchema.TaggedEnum({ RequestedCanvas: { event: CanvasViewportEvents } })

const toolOf = Schema.decodeUnknownSync(CanvasTool)

// The app keeps the scene, the selection and the tool, and answers every request with
// `answerCanvas`: select, change, command, undo and redo.
export const ScreensCanvas = Html.component({
	name: "ScreensCanvas",
	model: Schema.Struct({ canvas: CanvasState }),
	message: Message,
}).make({
	init: () => ({ canvas: canvasState(habitScreens) }),
	update: {
		RequestedCanvas: ($, { event }) => $.evolve({ canvas: (canvas) => answerCanvas(canvas, event, "copy") }),
	},
	view: (h, { canvas }) =>
		h.div.attrs(sx(styles.stage)).children(CanvasViewport(h, {
			props: {
				label: "Habit app — screens",
				shapes: canvas.shapes,
				selection: canvas.selection,
				tool: toolOf(canvas.tool),
				agentId: "canvas-demo",
			},
			onEmit: (event) => Message.RequestedCanvas({ event }),
		})),
})

export const example = {
	title: "Screens on a canvas",
	description: "Drag to move with smart guides, pull a handle to resize, Space-drag to pan, pinch or Mod-scroll to zoom. R, O, T and F draw; Mod+Z undoes.",
	stage: "fill",
}
