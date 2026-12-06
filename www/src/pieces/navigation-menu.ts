import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowright", "arrowleft"], does: "Move along the bar" },
		{ keys: ["arrowdown", "enter"], does: "Open a link's panel" },
		{ keys: ["tab"], does: "Walk into the open panel, then on past it" },
		{ keys: ["escape"], does: "Close the panel and go back to its link" },
	],
	accessibility: [
		"A `nav` landmark named by `label`. Plain links are real links; each group is a button that opens a panel of links, a list named by the group.",
		"The page showing is `aria-current=\"page\"`. Escape or a press outside closes the panel, and Escape puts focus back on its button.",
	],
	worstCase: "worst-case.ts",
}
