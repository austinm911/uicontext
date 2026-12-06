import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["digits"], does: "Fill the box; focus moves to the next" },
		{ keys: ["backspace"], does: "Clear the box, or the one before from an empty box" },
		{ keys: ["arrowleft", "arrowright"], does: "Move between boxes" },
		{ keys: ["mod+backspace"], does: "Clear the whole code" },
		{ keys: ["mod+v"], does: "Paste the whole code at once", native: true },
	],
	accessibility: [
		"The boxes form a group named by `label`, kept for screen readers when `hideLabel` hides it; the hint or error describes them.",
		"An error marks every box `aria-invalid` and is an alert, so it’s read as it appears. `autocomplete=\"one-time-code\"` lets a phone offer the code from its messages, and the dashes between groups are hidden from screen readers.",
	],
	worstCase: "worst-case.ts",
}
