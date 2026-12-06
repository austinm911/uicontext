import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["letters"], does: "Search apps and steps" },
		{ keys: ["arrowdown", "arrowup"], does: "Move the highlight" },
		{ keys: ["home", "end"], does: "Go to the first or the last option" },
		{ keys: ["enter"], does: "Pick the highlighted option" },
		{ keys: ["backspace"], does: "In an empty search, go back to the apps" },
		{ keys: ["escape"], does: "Clear the search, go back, then close" },
	],
	accessibility: [
		"The search box is a combobox: the arrows move through the results, Enter opens an app or picks an event, and Escape clears the search, then goes back, then asks to close.",
		"Results are a listbox in labelled groups; the number of results is announced as you type.",
		"Apps and events the workspace doesn't allow stay listed, marked unavailable, with the reason.",
	],
	worstCase: "worst-case.ts",
}
