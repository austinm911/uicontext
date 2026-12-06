import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["escape"], does: "In the search, clear it" },
	],
	accessibility: [
		"Each skill is an article named by its title; its on and off control is a switch, and every button names the skill it acts on.",
		"Scopes are a row of toggle buttons (`aria-pressed`). A missing name or description is announced and marked `aria-invalid`.",
		"Removing a skill asks first, and agents must name the skill they remove.",
	],
	worstCase: "worst-case.ts",
}
