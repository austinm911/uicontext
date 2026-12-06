import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright", "arrowup", "arrowdown"], does: "In a choice or a rating, pick the previous or the next" },
		{ keys: ["home", "end"], does: "Pick the first or the last" },
		{ keys: ["enter"], does: "In a link field, add the link" },
	],
	accessibility: [
		"Each field ties its label, help and error to the control, and marks it `aria-required` and `aria-invalid`.",
		"Choice cards and stars are radio groups: one Tab stop, and the arrow keys, Home and End move the choice.",
		"A field shows its error once you leave it. Submitting with errors lists them in an alert and moves focus to the first one; a refused response keeps what was typed.",
		"Agents fill fields by key, submit, and read any errors back from the page.",
	],
	worstCase: "worst-case.ts",
}
