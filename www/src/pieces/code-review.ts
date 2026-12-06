import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["mod+enter"], does: "Add the comment" },
		{ keys: ["escape"], does: "Close the comment box" },
	],
	accessibility: [
		"Every changed file is a diff with line numbers; Tab reaches one comment button and the arrow keys move it from line to line.",
		"A comment box takes focus as it opens: Mod+Enter adds the comment and Escape closes it. Each comment says whether it's a draft, sent or addressed in words.",
		"The drafts bar is a named region with one Send button. Agents read the comments and can write one on a named line.",
	],
	worstCase: "worst-case.ts",
}
