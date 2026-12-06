import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A button with `role=\"checkbox\"`: Tab reaches it and Space toggles it. A mixed box is announced as mixed.",
		"The visible label names it; without one, give it an `ariaLabel`. Inside a field, the field's label, hint and error are tied to it.",
		"A disabled checkbox can't be focused and is skipped when its form submits.",
	],
	worstCase: "worst-case.ts",
}
