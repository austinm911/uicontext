import { recordView } from "./keys.ts"
import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: recordView([
		{ keys: ["arrowleft", "arrowright"], does: "Move between a row’s cells; on a group, close or open it" },
		{ keys: ["home", "end"], does: "Go to the row’s first or last cell" },
		{ keys: ["pageup", "pagedown"], does: "Move ten rows" },
		{ keys: ["alt+arrowup", "alt+arrowdown"], does: "Move the row in a list you can reorder" },
	]),
	accessibility: [
		"A tree grid: arrows move between rows and cells, Enter edits or opens, Space or X selects, Shift extends the selection, Mod+A selects all.",
		"A locked cell, a refused edit or a note on a value shows its reason when the cell has focus or is tapped, and is read as the cell's description.",
	],
	worstCase: "worst-case.ts",
}
