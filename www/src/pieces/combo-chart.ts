import { chartKeys } from "./keys.ts"
import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: chartKeys,
	accessibility: [
		"Each axis is titled with the series it measures, and every value is announced in its own format as the arrow keys move.",
	],
	worstCase: "worst-case.ts",
}
