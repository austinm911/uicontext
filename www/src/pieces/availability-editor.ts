import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Three sections, each named by its heading. Each weekday is a list item named for the day, with a switch to turn it on and time menus named like “Monday, from” and “Monday, to”.",
		"Icon buttons say what and where (“Add hours on Monday”, “Copy Monday’s hours to the other days”). A day’s problem, such as an end before its start, is an alert under it, and a polite live region confirms a copy or a removal.",
	],
	worstCase: "worst-case.ts",
}
