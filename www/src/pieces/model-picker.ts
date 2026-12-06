import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The button is named for what it picks and the current model (“Model: Quill 4”). It opens a menu with a search field, the models grouped by family and the current one checked.",
		"Each model reads whole: its name, then what it’s good at, its context, its cost and whether it’s the default, in words instead of the badges and dollar signs. A model on another plan is disabled and says why.",
		"Agents read the current and default model and the ones that can be picked, and can pick another by id; an unavailable one is refused with its reason.",
	],
	worstCase: "worst-case.ts",
}
