import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["escape"], does: "In the search, clear it" },
	],
	accessibility: [
		"The lines are an ordered list in a focusable, scrolling `region`, both named by `label`. Each time is a `<time>` and each level a written tag (ERR, WRN), so errors don’t rest on color alone.",
		"The level filters and Wrap are toggle buttons with `aria-pressed`, each level with its count; the search field is named for the log.",
		"The line count, and how many pass the filter, is a `status`, so screen readers hear it change.",
	],
	worstCase: "worst-case.ts",
}
