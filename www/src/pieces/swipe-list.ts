import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A list named by its label. Every swipe action is also a button on the row, shown on hover or focus and named for the action and the row (“Archive: Weekly report”), so the keyboard and screen readers reach it without swiping.",
		"Unread rows say “Unread” before the title, not only with the dot and bold text. An empty list is a `role=\"status\"` that says so.",
	],
	worstCase: "worst-case.ts",
}
