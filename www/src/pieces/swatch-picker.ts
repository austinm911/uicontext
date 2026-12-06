import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["tab"], does: "Reach the swatches once, on the one picked", native: true },
		{ keys: ["arrowleft", "arrowright", "arrowup", "arrowdown"], does: "Pick the previous or the next color", native: true },
	],
	accessibility: [
		"A `fieldset` named by its `label` (still heard when `hideLabel` hides it), holding native radio buttons, so arrow keys move in either reading direction and the choice posts with a form.",
		"Each swatch says its `name` to a screen reader and as a tooltip, and the chosen one shows a check as well as a ring. On a touch screen each swatch gets a 44px target.",
	],
	worstCase: "worst-case.ts",
}
