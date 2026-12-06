import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The scrolling is the browser’s own, so wheel, touch, the keyboard and find in page all work. With a `label` the scrolling box is a `region` of that name, so a screen reader says what it holds.",
		"The thin scrollbar is drawn for the pointer and can be dragged; the faded edges show there’s more to scroll to.",
	],
	worstCase: "worst-case.ts",
}
