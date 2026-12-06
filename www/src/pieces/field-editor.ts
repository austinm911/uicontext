import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["enter"], does: "In a choice, add one below it" },
		{ keys: ["backspace"], does: "In an empty choice, remove it" },
		{ keys: ["alt+arrowup", "alt+arrowdown"], does: "Move the choice up or down" },
		{ keys: ["arrowleft", "arrowright", "arrowup", "arrowdown"], does: "On a color, pick the previous or the next" },
		{ keys: ["home", "end"], does: "On a color, pick the first or the last" },
	],
	accessibility: [
		"A modal dialog titled for the field; its name field takes focus when it opens, and Escape closes it without saving.",
		"Each choice has a labelled text field, Move up, Move down and Remove buttons named for it, and a color picker whose swatches say their color.",
		"Problems and refusals are alerts, and the preview is announced as it changes. Deleting a field asks first, inline.",
		"Agents rename, change the kind, save or delete; deleting is marked as consequential.",
	],
	worstCase: "worst-case.ts",
}
