import { chartKeys } from "./keys.ts"
import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: chartKeys,
	accessibility: [
		"The arrow keys step through each x and announce every series and the total; percent stacks read each share with its count.",
		"The hidden table lists every value, and View as table shows it.",
	],
	worstCase: "worst-case.ts",
}
