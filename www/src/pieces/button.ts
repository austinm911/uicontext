import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Renders a native `<button>` (type `button` unless you set it), so Enter and Space press it and it shows a focus ring on keyboard focus. `ButtonLink` renders a real `<a>` with the same look.",
		"An icon-only button needs an `aria-label`.",
	],
	worstCase: "worst-case.ts",
}
