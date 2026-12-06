import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Accept and Dismiss are buttons, and Why opens a popover with the reason that closes with Escape.",
		"Accepting, undoing and a refusal are announced as they happen.",
		"Agents see the field, the value and why it's suggested; accepting or dismissing must name the suggestion they read.",
	],
	worstCase: "worst-case.ts",
}
