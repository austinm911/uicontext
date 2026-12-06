import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Headings are real `h2` to `h4`, code is `pre` and `code`, quotes are `blockquote`, and links are real links.",
		"A to-do's box is a disabled checkbox named Done, so screen readers say whether it's checked. Nothing in it is editable or focusable except its links.",
	],
	worstCase: "worst-case.ts",
}
