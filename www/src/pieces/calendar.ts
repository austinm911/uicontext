import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright"], does: "Move a day" },
		{ keys: ["arrowup", "arrowdown"], does: "Move a week" },
		{ keys: ["home", "end"], does: "Go to the start or the end of the week" },
		{ keys: ["alt+arrowleft", "alt+arrowright", "alt+arrowup", "alt+arrowdown"], does: "On a record, move it a day or a week" },
	],
	accessibility: [
		"Previous, Today and Next move by a month; PageUp and PageDown do the same from anywhere in the calendar, and Shift moves by a year.",
		"The month is a table: each weekday is a column header, each day says its full date, and today is marked as the current date.",
		"Each record is a link or a button named by its title; its other fields are in its tooltip.",
	],
	worstCase: "worst-case.ts",
}
