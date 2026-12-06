import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A button with `role=\"switch\"`: Tab reaches it, and Space or Enter flips it. Screen readers say on or off.",
		"The visible label names it; without one, give it an `ariaLabel`. Inside a field, the field's label, hint and error are tied to it.",
	],
	worstCase: "worst-case.ts",
}
