import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowdown", "arrowup", "enter"], does: "Go to the same day a row down or up" },
		{ keys: ["escape"], does: "Drop what's typed in the cell" },
	],
	accessibility: [
		"A table titled by the week’s heading. Each hour field is named for its project and day; one that can’t be read is `aria-invalid` and described by the note under the table, a `role=\"status\"`.",
		"Remove buttons are named for their project. The week’s total reads as text against the target (“37:45 of 40:00”), and the bar beside it is hidden from screen readers.",
		"Once submitted (`readOnly`), the hours show as plain text with no fields.",
	],
	worstCase: "worst-case.ts",
}
