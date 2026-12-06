import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A combination is a `<kbd>` of `<kbd>`s. The caps show symbols, and screen readers hear words instead: \"Command K\", never \"⌘ K\".",
		"`mod` shows ⌘ on a Mac and Ctrl elsewhere, and is spoken to match.",
	],
	worstCase: "worst-case.ts",
}
