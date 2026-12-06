import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A `toolbar` named “Tools”. Each tool is a toggle button (`aria-pressed`) whose name says its shortcut, and its tooltip shows it.",
		"A group with more tools has a menu button beside it, named for the tools it holds; the mode switch is a segmented control named “Mode”.",
	],
	worstCase: "worst-case.ts",
}
