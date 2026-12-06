import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowdown", "arrowup"], does: "Move between rows" },
		{ keys: ["arrowright"], does: "Open a folder, or move into it" },
		{ keys: ["arrowleft"], does: "Close it, or move to its folder" },
		{ keys: ["home", "end"], does: "Go to the first or the last row" },
		{ keys: ["enter", "space"], does: "Select the row" },
		{ keys: ["*"], does: "Open every folder beside this one" },
		{ keys: ["letters"], does: "Jump to the next row that starts with what’s typed" },
	],
	accessibility: [
		"A `tree` named by `label`: each row is a `treeitem` with its level, its place among its siblings, `aria-expanded` on folders and `aria-selected`. Only one row is a Tab stop, and focus moves from row to row.",
		"A folder whose children are loading is `aria-busy`, and its “Loading…” row is a polite live region. A disabled row is `aria-disabled` and the arrow keys skip it.",
	],
	worstCase: "worst-case.ts",
}
