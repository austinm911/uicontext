import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A native button; give it an `accessibleName` such as \"Copy API key\" when several copy buttons share a label.",
		"Whether the copy worked is announced in a `status` beside it. If the browser refuses, it says to select the text instead.",
	],
	worstCase: "worst-case.ts",
}
