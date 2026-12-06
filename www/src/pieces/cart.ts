import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowup", "arrowdown"], does: "In a quantity, one more or one fewer" },
	],
	accessibility: [
		"A section named by its “Cart” heading. The item count and how far off free shipping is are polite live regions, so changes are read; the progress bar is hidden from screen readers.",
		"Each quantity is a group named for its line, with One fewer and One more buttons that turn off at the limits, and a text field that takes a typed number. Remove is described by the line’s name.",
		"Removing a line moves focus to its Undo; a code that doesn’t apply is read at once (`role=\"alert\"`) and tied to the code field.",
	],
	worstCase: "worst-case.ts",
}
