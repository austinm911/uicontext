import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright", "arrowup", "arrowdown"], does: "Move the crop; with Shift, further" },
		{ keys: ["+", "="], does: "Zoom in" },
		{ keys: ["-"], does: "Zoom out" },
		{ keys: ["0"], does: "Fit the frame to the picture again" },
	],
	accessibility: [
		"The stage is a `group` described as an image cropper and named by `label`; it takes focus, and a hidden hint says how to move and zoom.",
		"The zoom is a range slider read as a percentage, between Zoom out and Zoom in buttons. A picture that won’t load says so in a `role=\"alert\"`.",
	],
	worstCase: "worst-case.ts",
}
