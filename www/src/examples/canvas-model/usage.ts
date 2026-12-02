import { commit, type Edit, emptyHistory, undo } from "../../../../src/canvas/History.ts"
import { alignChanges, moveChanges, type Shape } from "../../../../src/canvas/Scene.ts"
import { snapMove } from "../../../../src/canvas/Snap.ts"

// Pure functions: run them in `update`, in tests, or on a server.
export const nudgeThenAlign = (shapes: ReadonlyArray<Shape>) => {
	let state: Edit = { shapes, selection: ["a", "b"], history: emptyHistory }
	state = commit(state, [moveChanges(state.shapes, ["a"], 8, 0)])
	state = commit(state, alignChanges(state.shapes, ["a", "b"], "top"))
	return undo(state)
}

export const snapped = snapMove({ x: 103, y: 0, w: 50, h: 50 }, [{ x: 0, y: 0, w: 100, h: 100 }], 5)
