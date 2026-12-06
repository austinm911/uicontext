import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["space", "enter"], does: "On a grip, pick the row up, then drop it" },
		{ keys: ["arrowup", "arrowdown"], does: "Move the picked-up row" },
		{ keys: ["home", "end"], does: "Move it to the top or the bottom" },
		{ keys: ["escape"], does: "Put it back where it was" },
	],
	accessibility: [
		"An ordered list named by `label`. Each row’s grip is a button named “Move” and the row’s label, so the list can be put in order without a pointer.",
		"A live region says each step by name and position: picked up, moved to 3 of 5, dropped, or put back.",
	],
	worstCase: "worst-case.ts",
}
