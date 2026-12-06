import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Every value reads as words: a rating is an image named like \"4 of 5\", an empty value says what's missing (\"No assignee\"), and a broken formula reads its error.",
		"The marks beside a value say who filled it, whether it's still being filled and whether its inputs changed, as named images with the same words in a tooltip.",
	],
	worstCase: "worst-case.ts",
}
