import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A list named by `label`; each row’s name and value fields are named for the variable (“Name, DATABASE_URL”), and a problem with the row is read as the name field’s description.",
		"The eye and lock buttons say whether they’re on with `aria-pressed`, and with the remove button are named for their variable; on a touch screen each reaches 44px. A secret’s value is a password field until its eye is pressed.",
		"The count of variables and secrets is read as a status as it changes.",
	],
	worstCase: "worst-case.ts",
}
