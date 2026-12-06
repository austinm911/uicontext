import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright"], does: "Move to the previous or the next card" },
		{ keys: ["arrowup", "arrowdown"], does: "Move to the nearest card in the row above or below" },
		{ keys: ["home", "end"], does: "Go to the first or the last card" },
	],
	accessibility: [
		"Cards are a labelled list; each card's title is a link or a button that opens the record.",
		"Covers are decorative, and outside links say which field and record they belong to.",
		"Agents read the cards and open one by id.",
	],
	worstCase: "worst-case.ts",
}
