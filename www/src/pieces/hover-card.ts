import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Each link is a plain `<a>` and stays the only way in: the card opens when the pointer rests on it or keyboard focus lands on it, focus never moves into the card, and it has no role of its own.",
		"Screen readers and touch screens follow the link instead, so the card holds nothing the link’s own page doesn’t. Escape closes it.",
	],
	worstCase: "worst-case.ts",
}
