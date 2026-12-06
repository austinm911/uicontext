import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"AspectImage is an `img` with its `alt`. With no picture, the placeholder is an `img` named by the alt text instead, so a missing photo still says what it was; an empty `alt` leaves both out of the accessibility tree.",
		"AspectRatio adds no role of its own: give an `iframe` or `video` inside it a `title` or label.",
	],
	worstCase: "worst-case.ts",
}
