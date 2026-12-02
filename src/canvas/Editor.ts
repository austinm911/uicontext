import { Schema } from "effect"
import { commit, type Edit, emptyHistory, redo, SceneHistory, undo } from "./History.ts"
import { type CanvasChange, CanvasCommand, runCommand, Shape } from "./Scene.ts"

// The state an app keeps for one canvas, and how it answers the viewport's requests. It's the
// smallest correct owner: apps with a server send the changes there first and commit when they're
// accepted; everything else is the same.
//
//   model: { canvas: CanvasState }
//   CanvasViewport(h, { props: { shapes: model.canvas.shapes, selection: model.canvas.selection, tool: model.canvas.tool, … },
//     onEmit: (event) => Msg.RequestedCanvas({ event }) })
//   RequestedCanvas: ($, { event }) => $.evolve({ canvas: (c) => answerCanvas(c, event, nonce) })

export const CanvasState = Schema.Struct({
	shapes: Schema.Array(Shape),
	selection: Schema.Array(Schema.String),
	history: SceneHistory,
	tool: Schema.String,
	/** counts the shapes commands made, for their ids */
	made: Schema.Number,
})
export type CanvasState = typeof CanvasState.Type

export const canvasState = (shapes: ReadonlyArray<Shape>, tool = "select"): CanvasState =>
	({ shapes, selection: [], history: emptyHistory, tool, made: 0 })

const asEdit = (state: CanvasState): Edit => ({ shapes: state.shapes, selection: state.selection, history: state.history })
const fromEdit = (state: CanvasState, edit: Edit): CanvasState => ({ ...state, ...edit })

export const changeCanvas = (state: CanvasState, changes: ReadonlyArray<CanvasChange>, options: { readonly selection?: ReadonlyArray<string>; readonly group?: string } = {}) =>
	fromEdit(state, commit(asEdit(state), changes, options))

export const commandCanvas = (state: CanvasState, command: CanvasCommand, prefix: string): CanvasState => {
	const result = runCommand(state.shapes, state.selection, command, (n) => `${prefix}-${state.made + n}`)
	return { ...changeCanvas(state, result.changes, { selection: result.selection }), made: state.made + 64 }
}

export const undoCanvas = (state: CanvasState) => fromEdit(state, undo(asEdit(state)))
export const redoCanvas = (state: CanvasState) => fromEdit(state, redo(asEdit(state)))

/** The viewport's requests an app answers the usual way. */
export type CanvasRequest =
	| { readonly _tag: "RequestedSelect"; readonly ids: ReadonlyArray<string> }
	| { readonly _tag: "RequestedChange"; readonly changes: ReadonlyArray<CanvasChange>; readonly group?: string | undefined }
	| { readonly _tag: "RequestedCommand"; readonly command: CanvasCommand }
	| { readonly _tag: "RequestedTool"; readonly tool: string }
	| { readonly _tag: "RequestedUndo" }
	| { readonly _tag: "RequestedRedo" }

/** Answers one request: selection, changes, commands, the tool, undo and redo. Others leave it as is. */
export const answerCanvas = (state: CanvasState, event: { readonly _tag: string }, prefix: string): CanvasState => {
	const e = event as CanvasRequest
	switch (e._tag) {
		case "RequestedSelect":
			return { ...state, selection: e.ids }
		case "RequestedChange":
			return changeCanvas(state, e.changes, e.group === undefined ? {} : { group: e.group })
		case "RequestedCommand":
			return commandCanvas(state, e.command, prefix)
		case "RequestedTool":
			return { ...state, tool: e.tool }
		case "RequestedUndo":
			return undoCanvas(state)
		case "RequestedRedo":
			return redoCanvas(state)
		default:
			return state
	}
}

export { CanvasCommand }
