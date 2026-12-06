import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A section named by its heading. The filters are toggle buttons (`aria-pressed`) that show how many cases each would leave.",
		"Each case is a list item named by its input; each version’s answer is a group named for the version, and pass or fail is said in words, not only color.",
		"Judging is a fieldset of radios per case, so Tab reaches a case and the arrows pick. A status line counts the cases judged so far.",
	],
	worstCase: "worst-case.ts",
}
