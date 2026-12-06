import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"On and off rows are switches (`role=\"switch\"`); choice rows are native selects. Each is described by its row's description.",
		"A row waiting on the app is marked busy, and a refusal is announced under it.",
		"A read-only list says why once, above it.",
	],
	worstCase: "worst-case.ts",
}
