import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["mod+enter"], does: "Give the main answer" },
		{ keys: ["escape"], does: "Give the answer that turns it down" },
	],
	accessibility: [
		"The exact action shows before the choices, so the person reads what they're allowing.",
		"An answer applies only to the action named by `digest`: an agent can't answer a different action than the one it read.",
		"After an answer the card says who answered and when, and its buttons go away.",
	],
	worstCase: "worst-case.ts",
}
