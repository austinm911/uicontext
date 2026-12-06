import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"An ordered list: each step reads its count, its share of the first step and of the step before.",
		"When steps can be picked they're toggle buttons (`aria-pressed`).",
	],
	worstCase: "worst-case.ts",
}
