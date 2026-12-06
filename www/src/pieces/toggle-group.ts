import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowright", "arrowleft"], does: "Move to the next or the previous button" },
		{ keys: ["home", "end"], does: "Go to the first or the last button" },
		{ keys: ["space", "enter"], does: "Press or release the button", native: true },
	],
	accessibility: [
		"A `group` named by its `label`, with one Tab stop; each button carries `aria-pressed`, so screen readers say whether it’s on, and a disabled one stays in the arrow keys’ path.",
		"With `iconOnly` each button is named by its label and shows it, with its shortcut, as a tooltip; the icons are hidden from screen readers.",
	],
	worstCase: "worst-case.ts",
}
