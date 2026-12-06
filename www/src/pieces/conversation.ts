import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["enter"], does: "Editing a message, save it" },
		{ keys: ["shift+enter"], does: "Editing a message, start a new line", native: true },
		{ keys: ["escape"], does: "Cancel the edit, or close the feedback form" },
	],
	accessibility: [
		"The conversation is a list; each message names its author and time for screen readers, and agent messages say who they acted for.",
		"Message actions appear on hover and on keyboard focus, and always on touch screens.",
		"Agents can read recent messages and take an action, naming the message it applies to.",
	],
	worstCase: "worst-case.ts",
}
