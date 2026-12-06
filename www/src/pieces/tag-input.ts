import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["letters"], does: "Filter the suggestions" },
		{ keys: ["arrowdown", "arrowup"], does: "Move through the suggestions" },
		{ keys: ["enter"], does: "Add the highlighted suggestion, or what’s typed" },
		{ keys: ["backspace"], does: "In an empty field, go to the last tag; on a tag, remove it" },
		{ keys: ["arrowleft", "arrowright"], does: "Move between tags and back to the field" },
		{ keys: ["escape"], does: "Close the suggestions" },
	],
	accessibility: [
		"A combobox named by its `label`, with a list of suggestions; each tag is an item focus can reach, with a remove button named for it (“Remove bug”).",
		"A refused tag (a duplicate, a bad address, one past the most allowed) says why in an alert under the field, which also describes it.",
	],
	worstCase: "worst-case.ts",
}
