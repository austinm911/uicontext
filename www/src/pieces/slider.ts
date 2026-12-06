import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowright", "arrowup"], does: "Increase by a step" },
		{ keys: ["arrowleft", "arrowdown"], does: "Decrease by a step" },
		{ keys: ["shift+arrowup", "pageup"], does: "Increase by a large step" },
		{ keys: ["shift+arrowdown", "pagedown"], does: "Decrease by a large step" },
		{ keys: ["home", "end"], does: "Go to the minimum or the maximum" },
	],
	accessibility: [
		"Each thumb is a native range input named by `label`; a range’s two are named “Price, minimum” and “Price, maximum”. Each value is spoken as `format` writes it (“$80”), not as a bare number.",
		"The value beside the label is an `output`; the bubble and the mark labels repeat it for the eye and are hidden from screen readers. A disabled slider is marked `aria-disabled`.",
	],
	worstCase: "worst-case.ts",
}
