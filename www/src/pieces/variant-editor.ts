import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["enter", "shift+enter"], does: "In a cell, go to the same cell a row down or up" },
		{ keys: ["enter"], does: "In a bulk price or stock, apply it to the selected rows" },
	],
	accessibility: [
		"Each variant is a table row headed by its values; every cell’s field and checkbox are named with them (“Price, M / Black”, “Offer M / Black”).",
		"A missing price, an unreadable number, a sale price above its compare-at price and a SKU used twice are marked invalid (`aria-invalid`); the summary line counts rows without a price and SKUs used twice, and is read as it changes.",
		"Ticking rows swaps the summary for a group of bulk edits whose count is read out.",
	],
	worstCase: "worst-case.ts",
}
