import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowdown", "arrowup"], does: "Move between rows" },
		{ keys: ["arrowright"], does: "Open an object or a list, or move into it" },
		{ keys: ["arrowleft"], does: "Close it, or move to its parent" },
		{ keys: ["home", "end"], does: "Go to the first or the last row" },
		{ keys: ["enter", "space"], does: "Open or close the row" },
		{ keys: ["*"], does: "Open every row beside this one" },
		{ keys: ["letters"], does: "Jump to the next name that starts with what’s typed" },
		{ keys: ["escape"], does: "In the search, clear it" },
	],
	accessibility: [
		"The value is a `tree` named by `label`: one Tab stop, and each row a `treeitem` with its level, position and `aria-expanded`.",
		"A closed object or list is read as its size in words (“3 keys”, “12 items”), not its braces; a string cut short keeps the whole value as a tooltip.",
		"With `searchable`, the field is named for the value and the number of matches is read out as a `status`.",
	],
	worstCase: "worst-case.ts",
}
