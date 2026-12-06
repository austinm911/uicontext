import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowup", "arrowdown"], does: "Raise or lower the value a step" },
		{ keys: ["shift+arrowup"], does: "Take ten steps" },
		{ keys: ["alt+arrowup"], does: "Take a tenth of a step" },
		{ keys: ["enter"], does: "Apply what's typed: a number, a sum, or +n to add to it" },
		{ keys: ["escape"], does: "Drop what's typed" },
	],
	accessibility: [
		"A text input named by `name`, with a decimal keypad on phones; the short `label` beside it is hidden from screen readers, and a mixed value shows “Mixed” as its placeholder.",
		"Dragging the label is a pointer shortcut: the arrow keys and typed maths do everything it does.",
	],
	worstCase: "worst-case.ts",
}
