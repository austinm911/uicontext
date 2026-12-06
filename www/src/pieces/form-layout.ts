import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Each section is a `section` named by its heading. After a refused submit the error summary is a `role=\"alert\"`, read out again on each submit, and its links move focus to their field instead of only scrolling.",
		"The save bar is a region named “Unsaved changes”; its line is a polite `status` that reads the count, Saving… and Saved, and becomes an `alert` when the save fails.",
		"LeaveDialog is an alert dialog that asks before unsaved changes are lost; Escape keeps editing.",
	],
	worstCase: "worst-case.ts",
}
