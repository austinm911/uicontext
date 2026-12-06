import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A section named by its heading, with the page’s own controls in a group named “Player”: Play, Back 10 seconds, a position slider whose value is read in words (“1 minute 7 seconds of 4 minutes”) and a Speed select.",
		"The transcript is a focusable list named with its line count; the line being spoken has `aria-current`, and each line’s time is a button named “Play from 0:12, Wei Chen”. Who talked how much is a named list with each share as text, so the colored bar only repeats it.",
		"Search sits in a `search` landmark and a status reads how many matches there are, or that there are none.",
	],
	worstCase: "worst-case.ts",
}
