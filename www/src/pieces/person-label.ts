import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The avatar is hidden from screen readers, since the name beside it says who it is; their presence is still read after the name (“Ada Okafor, away”).",
		"With `href` the whole row is one link, named by the name and the meta line. Both lines cut off with an ellipsis, so put anything essential in the name.",
	],
	worstCase: "worst-case.ts",
}
