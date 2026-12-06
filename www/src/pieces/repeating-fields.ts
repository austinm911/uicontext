import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowup", "arrowdown"], does: "On a row's handle, move the row up or down" },
		{ keys: ["escape"], does: "Dragging a row, put it back" },
	],
	accessibility: [
		"A `fieldset` named by its legend, with the rows as an ordered list. Each row is named by its noun and place (“teammate 2”), and so are its Reorder and Remove buttons.",
		"Focus is kept: a new row’s first field takes it, a removed row hands it to the next row or to Add, and a moved handle keeps it. Each move and removal is read out in a polite `status`: “Moved teammate 2 to position 1 of 3”.",
	],
	worstCase: "worst-case.ts",
}
