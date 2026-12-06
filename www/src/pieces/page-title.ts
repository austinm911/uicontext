import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["enter", "arrowdown"], does: "In the title, move on to the page" },
		{ keys: ["enter"], does: "In the icon search, pick the first match" },
		{ keys: ["arrowdown"], does: "In the icon search, move into the icons" },
		{ keys: ["arrowleft", "arrowright", "arrowup", "arrowdown"], does: "Move between icons" },
		{ keys: ["home", "end"], does: "Go to the first or the last icon" },
		{ keys: ["arrowup", "arrowdown"], does: "Repositioning the cover, move it a little" },
		{ keys: ["pageup", "pagedown"], does: "Repositioning the cover, move it a lot" },
		{ keys: ["enter", "escape"], does: "Keep the cover’s place, or cancel" },
	],
	accessibility: [
		"The title is a labelled text field; Enter or Down at its end moves into the page's body.",
		"Add icon and Add cover show on hover and on keyboard focus. The icon and cover pickers are popovers that close with Escape.",
		"A database page's properties are a description list of names and values.",
	],
	worstCase: "worst-case.ts",
}
