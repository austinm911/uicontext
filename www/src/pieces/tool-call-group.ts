import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The fold is a button with `aria-expanded`; the calls are an ordered list, each saying what it did in words, past tense once done.",
		"A running call has a spinner named Running, and a failed one says Failed with its output beside it. Reduced motion stops the spinner.",
	],
	worstCase: "worst-case.ts",
}
