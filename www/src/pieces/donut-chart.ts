import { chartEnds } from "./keys.ts"
import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowright", "arrowdown"], does: "Move to the next slice" },
		{ keys: ["arrowleft", "arrowup"], does: "Move to the previous slice" },
		...chartEnds,
		{ keys: ["enter", "space"], does: "Select the slice" },
		{ keys: ["escape"], does: "Clear the highlight" },
	],
	accessibility: [
		"Tab to the donut, then the arrow keys read each slice's value and share of the total. Enter selects it.",
		"The total in the middle is part of the chart's name, and the table lists every slice, including those folded into Other.",
	],
	worstCase: "worst-case.ts",
}
