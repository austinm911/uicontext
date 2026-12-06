import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["enter", "escape"], does: "Renaming an entry, keep the name or cancel" },
	],
	accessibility: [
		"A `section` named “Time tracker” whose form is named for its state (“Start a timer” or “Running timer”). The elapsed time is a `timer` read in words (“Running for 23 minutes”), not as digits.",
		"Each day is a section named by its heading, with its total in words. An entry’s name is a button that renames it in place, its length is read in words, and Continue and Delete are named for the entry.",
	],
	worstCase: "worst-case.ts",
}
