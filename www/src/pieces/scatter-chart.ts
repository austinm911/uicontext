import { chartEnds } from "./keys.ts"
import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowright", "arrowup"], does: "Move to the next dot" },
		{ keys: ["arrowleft", "arrowdown"], does: "Move to the previous dot" },
		...chartEnds,
		{ keys: ["enter", "space"], does: "Select the dot" },
		{ keys: ["escape"], does: "Clear the highlight" },
	],
	accessibility: [
		"A `figure` named by its label. Tab to the plot: its name gives both axes and the number of points, and each dot the arrow keys reach is announced with its group and values.",
		"With more than one group, the legend’s entries are toggle buttons (`aria-pressed`). A hidden table lists every point, and View as table shows it.",
	],
	worstCase: "worst-case.ts",
}
