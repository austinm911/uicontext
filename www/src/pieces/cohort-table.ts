import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright", "arrowup", "arrowdown"], does: "Move between cells" },
		{ keys: ["home", "end"], does: "Go to the row’s first or last cell" },
		{ keys: ["mod+home", "mod+end"], does: "Go to the first or the last cell" },
		{ keys: ["enter"], does: "Open the cohort’s period" },
	],
	accessibility: [
		"A `grid` named by its title, with one cell in the tab order. Focus moves cell to cell, and a polite line under it reads the cell in full: cohort, period, count and share.",
		"Periods a cohort hasn’t reached yet are labeled so. The share and count switch is a pair of toggle buttons (`aria-pressed`), and the shade only repeats each cell’s number.",
	],
	worstCase: "worst-case.ts",
}
