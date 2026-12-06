import { chartEnds } from "./keys.ts"
import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowright", "arrowleft"], does: "Move to the next or the previous bin" },
		...chartEnds,
		{ keys: ["enter", "space"], does: "With a range, narrow it to the bin" },
	],
	accessibility: [
		"A `figure` named by its caption. The count beside the title is a polite live region, so moving the range is heard as how many fall inside it.",
		"Tab to the plot, a named group, and each bin the arrow keys reach is announced with its span, count and share. The range is the kit’s two-thumb slider.",
		"Show as table (`aria-pressed`) swaps the bars for every bin’s numbers.",
	],
	worstCase: "worst-case.ts",
}
