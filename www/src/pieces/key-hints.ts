import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A list named “Keyboard shortcuts” (or its `label`). Each hint is read as one sentence, “Up arrow or Down arrow: Move”, while the keycaps and label on screen are hidden from screen readers.",
		"It hides itself on touch screens, unless `touch` keeps it.",
	],
	worstCase: "worst-case.ts",
}
