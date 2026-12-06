import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Each reaction is a toggle button (`aria-pressed`) that says the emoji, the count and who reacted, including you.",
		"Add a reaction opens a grid of emoji buttons in a popover that closes with Escape; emoji you've already used are marked pressed.",
	],
	worstCase: "worst-case.ts",
}
