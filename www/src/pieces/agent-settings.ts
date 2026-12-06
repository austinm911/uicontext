import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The settings are a labelled form: name, description and instructions are fields, and model, tools and knowledge are fieldsets with legends.",
		"The primary star is a toggle button (`aria-pressed`), and a disabled control says why.",
		"Deleting asks first, and can ask you to type the agent's name. Agents can edit, save and publish, and must name the agent they delete.",
	],
	worstCase: "worst-case.ts",
}
