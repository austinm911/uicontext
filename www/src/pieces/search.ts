import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowdown", "arrowup"], does: "Move through the results, or recent searches before anything's typed" },
		{ keys: ["enter"], does: "Open the result, or run the recent search" },
	],
	accessibility: [
		"The field is a combobox inside a `search` landmark: Up and Down move through the results and Enter opens one, while focus stays in the field.",
		"The source filters are toggle buttons (`aria-pressed`), the result count is a status, and the AI answer is a live region that says when it's still being written.",
		"Agents search, filter, open a result, and ask for or stop an answer.",
	],
	worstCase: "worst-case.ts",
}
