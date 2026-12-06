import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Opens after a short hover and at once on keyboard focus; closes on leaving, blur, Escape or pressing the trigger. Its text is the trigger’s description, unless `describesTrigger` is off for a tip that repeats the label.",
		"It never shows on touch, so keep it to hints that add to what’s on screen; a reason something can’t be done belongs in visible text.",
	],
	worstCase: "worst-case.ts",
}
