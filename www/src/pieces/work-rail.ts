import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"An `aside` named Task details. Each card is a `<details>` whose summary carries its count (“2 of 4”), so Enter or Space folds it.",
		"The plan is an ordered list: each step’s mark is named Done, Now or Not started, and the current step is `aria-current=\"step\"`.",
		"Outputs are toggle buttons (`aria-pressed` marks the one open), disabled while the file is still being made, which is said in text.",
	],
	worstCase: "worst-case.ts",
}
