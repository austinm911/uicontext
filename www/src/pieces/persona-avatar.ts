import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"An `svg` hidden from screen readers unless it has a `label`, then an `img` with that name; leave it unlabelled when the agent’s name sits beside it.",
		"What the agent is doing shows only as motion and a colored dot and isn’t spoken, so say it in text nearby. Under reduced motion the face holds still and the dots stay.",
	],
	worstCase: "worst-case.ts",
}
