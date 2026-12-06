import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowup", "arrowdown"], does: "Move between rows" },
		{ keys: ["arrowleft", "arrowright"], does: "Move the bar a day; time runs left to right in every language" },
		{ keys: ["shift+arrowleft", "shift+arrowright"], does: "Move the bar a week" },
		{ keys: ["alt+arrowleft", "alt+arrowright"], does: "Change the end date" },
		{ keys: ["enter"], does: "Open the record" },
		{ keys: ["escape"], does: "Cancel a drag" },
	],
	accessibility: [
		"Each bar is focusable and says its dates and what blocks it. A locked bar says why when it has focus or is tapped.",
	],
	worstCase: "worst-case.ts",
}
