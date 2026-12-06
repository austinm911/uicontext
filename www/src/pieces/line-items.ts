import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["enter"], does: "Go to the next line; on the last, start a new one" },
	],
	accessibility: [
		"The lines are an ordered list named by the title. Every field is named with its line (“Quantity, line 2, Logo and type system”), and so is each line’s amount and its Move and Remove buttons.",
		"Adding a line, or Enter on the last one, puts focus in the new line’s description; removing one moves focus to the line that took its place.",
		"The total is a status region, so a screen reader hears it change as you type.",
	],
	worstCase: "worst-case.ts",
}
