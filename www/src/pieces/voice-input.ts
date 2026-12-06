import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["enter"], does: "While listening, finish and keep the words" },
		{ keys: ["escape"], does: "Stop listening without keeping them" },
	],
	accessibility: [
		"The mic is a named toggle button: `aria-pressed` says when it’s listening. A tap moves focus to Send; sending or cancelling brings it back to the mic.",
		"The listening panel is a named group. What’s been heard is read through a polite live region, while the level meter and clock are hidden from screen readers.",
		"A blocked or missing microphone shows as an alert that says what happened, with a Close button.",
	],
	worstCase: "worst-case.ts",
}
