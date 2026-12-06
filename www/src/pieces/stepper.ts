import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A `nav` landmark named Progress (or `label`) holding an ordered list; the current step is `aria-current=\"step\"`.",
		"Each step is read whole, as “Step 2 of 4: Match columns, needs attention”, so its state isn’t told by color or icon alone. Steps already reached are buttons back to them; the rest are plain text.",
	],
	worstCase: "worst-case.ts",
}
