import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright"], does: "Move the line by a step" },
		{ keys: ["shift+arrowleft", "shift+arrowright"], does: "Move the line by ten steps" },
		{ keys: ["pageup", "pagedown"], does: "Move the line by ten steps" },
		{ keys: ["home", "end"], does: "Move the line to either edge" },
	],
	accessibility: [
		"A `figure` named by its caption. The handle is a `slider` named “Kitchen: how much of Before shows”, whose value is read as “40% Before, 60% After”.",
		"Both pictures keep their alt text; the Before and After chips over them are hidden from screen readers, as the slider already says them.",
		"With `modes`, a segmented control switches to Side by side, where each picture has its own caption.",
	],
	worstCase: "worst-case.ts",
}
