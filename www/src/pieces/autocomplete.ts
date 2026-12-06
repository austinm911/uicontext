import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["letters"], does: "Type; the suggestions follow" },
		{ keys: ["arrowdown", "arrowup"], does: "Open the suggestions, and move through them" },
		{ keys: ["enter"], does: "Fill in the highlighted suggestion" },
		{ keys: ["escape"], does: "Close the suggestions; again, clear the text" },
	],
	accessibility: [
		"The input is a `combobox` named by `label` (kept for screen readers when hidden), with a list of suggestions; focus stays in the field while the arrows highlight them. The clear button is named “Clear city”.",
		"A hidden live region says how many suggestions there are, or that it’s looking, so the count is heard without reading the list. The bold part of each suggestion only marks the match for the eye.",
	],
	worstCase: "worst-case.ts",
}
