import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"It draws nothing: the app’s own button starts and stops it, so give that button `aria-pressed` or a label that changes to Stop, as the example does.",
		"The voice skips markup and link targets and says “Code omitted” in place of a code block. Where the browser has no voice it ends at once with `unavailable`, so the app can say so in text.",
	],
	worstCase: "worst-case.ts",
}
