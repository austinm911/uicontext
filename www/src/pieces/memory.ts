import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["escape"], does: "In the search, clear it" },
	],
	accessibility: [
		"Each entry's buttons name the entry they act on: approve, reject, correct or forget.",
		"Using memory is a switch, and a refusal or error is announced. Cancelling a correction returns focus to the heading.",
		"Forgetting asks first, and resetting asks twice. Agents must name the entry or memory they remove.",
	],
	worstCase: "worst-case.ts",
}
