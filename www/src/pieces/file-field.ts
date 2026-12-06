import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A file input labeled by its Form Field, or by `label`, with the accepted types as its description when no Form Field gives them; Enter or Space opens the picker.",
		"Files turned away are read out in a `role=\"alert\"` and mark the field `aria-invalid`. Remove and Retry name their file.",
		"With `multiple`, the chosen files are a list named by `label`; when one is removed, focus moves to the file that took its place.",
	],
	worstCase: "worst-case.ts",
}
