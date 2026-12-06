import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowdown", "arrowup"], does: "On a comment button, move it to the next or the previous line" },
		{ keys: ["home", "end"], does: "Move it to the first or the last line" },
	],
	accessibility: [
		"Removed text is a `<del>` and added text an `<ins>`, so the change reads as words, not only as color.",
		"Each change has Accept and Reject buttons that name the line they apply to, and a decided change says so as a status.",
		"Agents accept or reject one change by its key, or all of them; with `final`, accepting is marked as consequential.",
	],
	worstCase: "worst-case.ts",
}
