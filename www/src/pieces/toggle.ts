import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Renders a native `<button>` with `aria-pressed`, so Enter and Space press it and screen readers say whether it's on.",
		"An icon-only toggle needs an `aria-label`.",
	],
	worstCase: "worst-case.ts",
}
