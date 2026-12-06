import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["f6"], does: "Move focus to the toasts, and back to the page" },
		{ keys: ["tab"], does: "Reach a toast’s action and close button" },
		{ keys: ["escape"], does: "Close the focused toast" },
	],
	accessibility: [
		"Toasts are read out politely, without interrupting, and never take focus.",
		"F6 moves focus to the stack and back. The timer pauses while focus or the pointer is on it, so there's time to reach an action like Undo.",
		"Each toast has a Dismiss button, and the stack stays usable above an open dialog.",
	],
	worstCase: "worst-case.ts",
}
