import { chartKeys } from "./keys.ts"
import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: chartKeys,
	accessibility: [
		"The arrow keys step through the categories, Up and Down for sideways bars, and announce every series at that category.",
		"Long category names are shortened on the axis only; the tooltip, the announcement and the table use them in full.",
	],
	worstCase: "worst-case.ts",
}
