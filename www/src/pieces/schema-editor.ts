import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["enter"], does: "In a field's name, add a field after it" },
		{ keys: ["alt+arrowup", "alt+arrowdown"], does: "Move the field up or down" },
	],
	accessibility: [
		"A section named by its label. Each field is a list item named by its name field, which says how deeply it’s nested, and every type, move and remove control names the field it acts on.",
		"A problem is written under its field and read as the name’s description; how many fields need a fix is announced politely.",
		"Adding a field moves focus to its name, and removing one moves focus to the next. JSON Schema is a toggle button (`aria-pressed`).",
	],
	worstCase: "worst-case.ts",
}
