import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright"], does: "Show the previous or the next view" },
		{ keys: ["home", "end"], does: "Show the first or the last view" },
		{ keys: ["enter", "escape"], does: "Renaming the title, keep it or cancel" },
	],
	accessibility: [
		"The views are tabs: one Tab stop, the arrow keys move between them and show each.",
		"The title is a button that turns into a field; Enter keeps the new name and Escape cancels.",
	],
	worstCase: "worst-case.ts",
}
