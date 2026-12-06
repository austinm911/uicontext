import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["mod+enter"], does: "Add the rule being written" },
		{ keys: ["escape"], does: "Stop writing it" },
	],
	accessibility: [
		"Each tool is a fieldset whose modes are radio buttons; a mode that can't be chosen says why, read as its description.",
		"A read-only list says why above it, and a refused change is announced.",
		"Plain-language rules are a list with a labelled field to add one, and each Remove button names its rule. Agents must name the rule or tool they change.",
	],
	worstCase: "worst-case.ts",
}
