import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["letters"], does: "Search emoji" },
		{ keys: ["enter"], does: "In the search, pick the first match" },
		{ keys: ["arrowdown"], does: "In the search, move into the emoji" },
		{ keys: ["arrowleft", "arrowright", "arrowup", "arrowdown"], does: "Move between emoji; up from the top row goes back to the search" },
		{ keys: ["home", "end"], does: "Go to the first or the last emoji" },
	],
	accessibility: [
		"The search field takes focus as the picker opens; Down moves into the grid, the arrows move by row and column, and Enter in the field picks the first match.",
		"Each emoji is a button named for it (`tada`), pressed when it's already yours. Categories are toggle buttons.",
	],
	worstCase: "worst-case.ts",
}
