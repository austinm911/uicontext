import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A file input named by `label` fills the zone: Tab reaches it and Enter or Space opens the file picker, and the prompt and the accepted types are read as its description.",
		"Files turned away are listed with their reasons in a `role=\"alert\"`. With `disabledReason` the input is disabled and the reason is read as its description.",
		"With `page`, the cover that shows while files are dragged over the page is hidden from screen readers.",
	],
	worstCase: "worst-case.ts",
}
