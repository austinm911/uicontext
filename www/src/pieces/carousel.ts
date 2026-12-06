import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright"], does: "Go to the previous or the next slide" },
		{ keys: ["home", "end"], does: "Go to the first or the last slide" },
	],
	accessibility: [
		"A `region` named by `label` and described as a carousel; each slide is a group named “3 of 8”. The row itself takes focus, and its name says the arrow keys move between slides.",
		"The previous and next buttons and the dots are named (“Slide 3”), and the current dot is `aria-current`. After a move a polite live region says “Slide 3 of 8” once, without reading every slide.",
	],
	worstCase: "worst-case.ts",
}
