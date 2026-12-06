import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A `fieldset` whose legend is `label`. Draw and Type are buttons with `aria-pressed`; Type gives a text field for the full name, the keyboard’s way to sign.",
		"The pad is an `img` whose name says whether it’s signed: “Received by: not signed”, the typed name, or how many strokes were drawn.",
		"With `invalid` and no signature, “Sign here to continue.” is read in a `role=\"alert\"`.",
	],
	worstCase: "worst-case.ts",
}
