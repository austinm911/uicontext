import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["escape"], does: "In a confirmation, keep things as they are" },
	],
	accessibility: [
		"Each connector is a labelled group; its status is text, never color alone.",
		"Disconnecting asks first and says what stops.",
		"The catalog's search is a `search` landmark, and its count of results is announced as you filter.",
	],
	worstCase: "worst-case.ts",
}
