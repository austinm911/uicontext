import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright", "arrowup", "arrowdown"], does: "Move between days and people" },
		{ keys: ["home", "end"], does: "Go to the first or the last day" },
		{ keys: ["alt+arrowleft", "alt+arrowright", "alt+arrowup", "alt+arrowdown"], does: "Move the cell’s last shift along" },
		{ keys: ["enter", "space"], does: "Edit the cell’s last shift, or add one" },
		{ keys: ["delete", "backspace"], does: "Remove the cell’s last shift" },
	],
	accessibility: [
		"A `grid` captioned with the week, one tab stop: the arrow keys, Home and End move focus between cells. An empty cell is named for the person, the day and “no shift”; a shift is a button that reads its times and length, and says when it overlaps another.",
		"Each person’s row header reads their role and hours this week, with “over 40” past the limit; each day’s head reads how many are on against how many are needed, and “short” when it’s under.",
		"Opening a shift shows a group of labelled time fields with Remove and Done; its length is announced as the times change.",
	],
	worstCase: "worst-case.ts",
}
