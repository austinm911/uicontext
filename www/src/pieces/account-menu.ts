import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A button named for the workspace or person opens a menu: the arrow keys move, Enter picks, and Escape closes with focus back on the button.",
		"Workspaces are a radio group, so the current one reads as checked. Items with an `href` are real links.",
		"Agents can choose an item or switch workspace, but signing out is left to the person.",
	],
	worstCase: "worst-case.ts",
}
