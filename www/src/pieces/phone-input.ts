import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Two controls: a native `<select>` for the country, named with the country and its code (“Country calling code: United Kingdom +44”), and a `tel` field named by its Form Field or `label`, which opens the phone keypad.",
		"The number is always laid out left to right, even on a right-to-left page; the flag and code shown beside it are hidden from screen readers, which hear them from the select.",
	],
	worstCase: "worst-case.ts",
}
