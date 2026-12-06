import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A `figure` holding a list of tiles, largest first. Each tile gives screen readers its full name, group, value and share, even when it’s too small to show them.",
		"With `onSelect` each tile is a button in the tab order, however small.",
	],
	worstCase: "worst-case.ts",
}
