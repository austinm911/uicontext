import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A `progressbar` named by `label` (kept for screen readers when hidden) with its value, read together: “Uploading 3 of 5 files, 62%”, or `valueText` (“8 of 10 GB”) when a percentage isn’t clearest.",
		"While the amount is unknown it has no value, so it’s read as busy rather than 0%. The ring’s drawing is hidden; its label and value carry it.",
	],
	worstCase: "worst-case.ts",
}
