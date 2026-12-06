import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A `fieldset` whose legend asks the question, so each checkbox is heard with it; each is named by its label and described by the line under it.",
		"The All checkbox is `mixed` while some are on, and says how many (“3 of 5”). A `min` error is an alert that marks every box invalid; at `max` the rest turn off and a polite line says it’s the most you can choose.",
	],
	worstCase: "worst-case.ts",
}
