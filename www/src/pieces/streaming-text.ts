import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Screen readers hear the end state, not every word: the footer is a status that says Writing, then done, stopped (and by whom) or failed (and why).",
		"The message is marked busy while it runs, and Stop is a real button.",
		"The agent's reasoning folds into a `<details>` that opens with Enter or Space.",
	],
	worstCase: "worst-case.ts",
}
