import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["enter"], does: "In a choice, go to the next one, adding one at the end" },
		{ keys: ["alt+arrowup", "alt+arrowdown"], does: "Move the choice up or down" },
	],
	accessibility: [
		"The poll is a section named by its question. Before you vote, the choices are native radio buttons, or checkboxes when several may be picked, in a group named by the question.",
		"The results are a list named “Results so far” (or “Result” once closed); each choice says its share and count in words, and yours says “your vote” beside the tick.",
		"In `PollComposer`, each choice is a field named “Choice 1”, “Choice 2” and so on, with move and remove buttons named for it; a problem with the poll is read out as an alert.",
	],
	worstCase: "worst-case.ts",
}
