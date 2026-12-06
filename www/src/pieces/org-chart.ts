import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowdown", "arrowup"], does: "Move between people" },
		{ keys: ["arrowright"], does: "Show someone’s reports, or move to the first" },
		{ keys: ["arrowleft"], does: "Hide them, or move to the manager" },
		{ keys: ["home", "end"], does: "Go to the first or the last person" },
		{ keys: ["*"], does: "Show the reports of everyone beside this person" },
		{ keys: ["enter"], does: "Open the person" },
		{ keys: ["space"], does: "Select the person" },
		{ keys: ["enter", "shift+enter"], does: "In the search, go to the next or the previous match" },
		{ keys: ["escape"], does: "Clear the search" },
	],
	accessibility: [
		"A `tree` named by `label`: each card is a `treeitem` with its level, its place among its peers, `aria-expanded` when it has reports, and `aria-selected`. One card is a Tab stop, and focus moves from card to card.",
		"The search field is named for the chart, and the match count beside it is a `status`. The report counts and the lines are hidden from screen readers, since the keys open and close from the card.",
	],
	worstCase: "worst-case.ts",
}
