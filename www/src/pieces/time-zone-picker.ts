import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["letters"], does: "Filter by city, country or offset" },
		{ keys: ["arrowdown", "arrowup"], does: "Move the highlight" },
		{ keys: ["enter"], does: "Pick the highlighted zone" },
		{ keys: ["escape"], does: "Close the list" },
	],
	accessibility: [
		"A `combobox` named by its label; its button shows the city and the offset. The list opens with a search box named “Find a <label>” and puts “Your time zone” above the rest.",
		"Each option reads its city, offset and the zone’s name, and the list says when nothing matches.",
		"Agents can read the zone, its offset and the reader’s zone, and pick one by its IANA name; a name that isn’t a zone is refused.",
	],
	worstCase: "worst-case.ts",
}
