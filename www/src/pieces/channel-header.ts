import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright"], does: "Show the previous or the next tab" },
		{ keys: ["home", "end"], does: "Show the first or the last tab" },
	],
	accessibility: [
		"The name is a heading; the members, call and options are named buttons, and the call button says when a call is going on.",
		"Messages, Files and Pins are tabs; notifications are a radio group in the options menu, and Mute a checkbox item.",
	],
	worstCase: "worst-case.ts",
}
