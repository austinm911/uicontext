import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { answerCanvas, type CanvasState } from "../../../../src/canvas/Editor.ts"
import { CanvasViewport, CanvasViewportEvents } from "../../../../src/canvas/Viewport.ts"

const Message = UiSchema.TaggedEnum({ RequestedCanvas: { event: CanvasViewportEvents } })

// The app keeps the scene, the selection and the tool; `answerCanvas` applies each request with undo.
export const Board = (h: Html.H<typeof Message.Type>, canvas: CanvasState) =>
	CanvasViewport(h, {
		props: { label: "Flows", shapes: canvas.shapes, selection: canvas.selection, tool: "select" },
		onEmit: (event) => Message.RequestedCanvas({ event }),
	})

export const reduce = (canvas: CanvasState, event: typeof CanvasViewportEvents.Type) => answerCanvas(canvas, event, "shape")
