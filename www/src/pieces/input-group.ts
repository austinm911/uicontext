import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"One frame around a native input: the input keeps its own label, and the focus ring and error color go around the whole group.",
		"Fixed words, icons and key hints inside it are hidden from screen readers, so say what matters in the label (“Price in USD”). A button inside is its own Tab stop after the input, and an icon-only one is named by its `label`.",
	],
	worstCase: "worst-case.ts",
}
