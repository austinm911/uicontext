import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"No view of its own: the scene, camera, snapping and undo history the canvas pieces share, as pure functions.",
		"Each shape’s `name` is what the Layer Tree lists and the canvas announces when it’s selected; `nextName` gives new shapes a readable one such as “Rectangle 4”.",
	],
	worstCase: { none: "Pure functions with no view: the Canvas worst case shows its scenes at their worst." },
}
