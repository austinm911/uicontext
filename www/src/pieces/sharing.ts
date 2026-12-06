import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowdown", "arrowup"], does: "Move through the suggestions" },
		{ keys: ["enter", "tab", ","], does: "Add the suggestion, or the address typed" },
		{ keys: ["enter"], does: "With nothing typed, send the invite" },
		{ keys: ["backspace"], does: "In an empty field, remove the last person added" },
		{ keys: ["escape"], does: "Clear what's typed; in a confirmation, keep things as they are" },
	],
	accessibility: [
		"Opens as a modal dialog or sits inline, titled either way. Adding someone is a form with labelled selects for the person and the role.",
		"Each person has a role select and a Remove button named for them; roles above your own access are disabled, and locked entries say why.",
		"Removing someone and widening general access ask first, inline. Copying a link, a pending change and a refusal are announced.",
		"Agents read who has which role; adding, changing, removing and widening access are consequential and name the entry they change.",
	],
	worstCase: "worst-case.ts",
}
