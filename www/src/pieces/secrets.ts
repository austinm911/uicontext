import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["escape"], does: "In a confirmation, keep things as they are" },
	],
	accessibility: [
		"The value is a masked input with a Show button (`aria-pressed`); nothing typed is kept after it's sent.",
		"Saved secrets show their name and who saved them, never their value.",
		"A value shown once is selected when focused, and copying it says whether it worked.",
	],
	worstCase: "worst-case.ts",
}
