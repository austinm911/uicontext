import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The setting is a fieldset with radios for a few options or a select for many; where its value comes from is tied to it with `aria-describedby`.",
		"Locked options stay in the list and say why they can't be chosen.",
		"The tree is a `nav` of links, the scope being edited marked `aria-current=\"page\"`.",
	],
	worstCase: "worst-case.ts",
}
