import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The list and the detail are each a `section` named by `listLabel` and `detailLabel`, and each scrolls on its own.",
		"In a narrow frame only one shows and the other is hidden from screen readers too; the detail starts with a “Back to Inbox” button that returns to the list.",
	],
	worstCase: "worst-case.ts",
}
