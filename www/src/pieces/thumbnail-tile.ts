import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"As a link or a button the whole tile is one target, named by its name and meta line; the type badge and the check are hidden from screen readers.",
		"With `onPress` and `selected` it’s a toggle button with `aria-pressed`, so being chosen is heard, not only seen as a ring. An `action` sits outside the tile’s own target as its own Tab stop.",
	],
	worstCase: "worst-case.ts",
}
