import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowdown", "enter"], does: "In the search, move into the list" },
		{ keys: ["arrowdown", "arrowup"], does: "Move between rows; up from the first goes back to the search" },
		{ keys: ["arrowright"], does: "Open a branch, or move into it" },
		{ keys: ["arrowleft"], does: "Close it, or move to its parent" },
		{ keys: ["home", "end"], does: "Go to the first or the last row" },
		{ keys: ["enter", "space"], does: "Pick the row, or tick it" },
	],
	accessibility: [
		"The button is named by `label` and the current choice, and opens a popover with focus in its search; the rows are a `tree` of `treeitem`s that say their level and whether they’re open.",
		"Picking one at a time, a row says whether it’s picked with `aria-selected`; with `multiple`, `aria-checked` says on, off or mixed, as its box shows, and a count of what’s chosen is read as it changes.",
		"A search with no matches says so as a status.",
	],
	worstCase: "worst-case.ts",
}
