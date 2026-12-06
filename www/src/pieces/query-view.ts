import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"While loading, the skeleton is one busy `status` that reads its `label` (“Loading deals”) once. A failure is an `alert` with the app’s sentence and a Try again button, so it never passes for loading or empty.",
		"Load more is a button that points at its list with `aria-controls`, and is disabled and `aria-busy` while more arrive.",
	],
	worstCase: "worst-case.ts",
}
