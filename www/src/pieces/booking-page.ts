import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright"], does: "Go a day earlier or later" },
		{ keys: ["arrowup", "arrowdown"], does: "Go a week earlier or later" },
		{ keys: ["enter", "space"], does: "Pick the day and show its times" },
	],
	accessibility: [
		"The month is a `grid` with one tab stop; each day is a button that reads its date and how many times it has, `aria-pressed` once picked and `aria-current=\"date\"` for today. The month’s name is announced as it changes.",
		"Picking a day moves focus to its list of times, each a button that reads the time and the length; the length and the 12h or 24h clock are `aria-pressed` toggles.",
		"The form focuses the name field; a refused booking is an alert with the reason, and the confirmation is a `role=\"status\"`.",
	],
	worstCase: "worst-case.ts",
}
