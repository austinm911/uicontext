import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"An ordered list named by its label (“Agenda” by default). Each day is an `h3` with a `time`, saying “Today” or “Tomorrow” before the date.",
		"Each event is a button that reads its times, title and place, with “All day”, “Day 2 of 3” and “Repeats” in words; it’s `aria-expanded` while its details are open.",
		"A period with nothing in it is a `role=\"status\"` that says so.",
	],
	worstCase: "worst-case.ts",
}
