import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright"], does: "Show the previous or the next picture" },
		{ keys: ["home", "end"], does: "Show the first or the last picture" },
		{ keys: ["="], does: "Zoom in" },
		{ keys: ["-", "0"], does: "Zoom back out" },
		{ keys: ["arrowup", "arrowdown"], does: "Zoomed in, look up or down" },
	],
	accessibility: [
		"The thumbnails are a list named by `label`; each is a button named by its picture’s alt text (“…, open full size”) that opens a dialog.",
		"In the dialog, “3 of 5” is read as it changes, the picture keeps its alt text, Zoom is a toggle (`aria-pressed`), and the strip marks the one shown with `aria-current`.",
		"Escape closes it and focus goes back to the thumbnail it opened from.",
	],
	worstCase: "worst-case.ts",
}
