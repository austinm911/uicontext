import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowright", "arrowleft"], does: "Give one star more or less", native: true },
		{ keys: ["tab"], does: "Reach the stars once, on the score given", native: true },
	],
	accessibility: [
		"A `fieldset` whose legend is `label` (kept for screen readers when it isn’t shown), holding native radio buttons: Tab reaches the group once and the arrows move through it. Each star is named in words, with its word when given (“4 stars, Great”).",
		"RatingDisplay is one `img` read as a sentence, “4.6 out of 5, from 1,284 ratings”, so the part-filled stars aren’t the only way to tell the score.",
	],
	worstCase: "worst-case.ts",
}
