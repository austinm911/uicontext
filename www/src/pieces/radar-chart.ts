import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowright", "arrowdown"], does: "Read the next measure" },
		{ keys: ["arrowleft", "arrowup"], does: "Read the previous measure" },
		{ keys: ["home", "end"], does: "Go to the first or the last measure" },
	],
	accessibility: [
		"A `figure` named by its caption. Tab to the plot, a named group, and each measure the arrow keys reach is announced with every shape’s value on it, highest first.",
		"With more than one shape, the legend’s entries are toggle buttons (`aria-pressed`). Show as table gives every value by measure.",
	],
	worstCase: "worst-case.ts",
}
