import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["mod+enter"], does: "Keep the suggestion" },
		{ keys: ["escape"], does: "Stop it while it writes, or discard the suggestion" },
	],
	accessibility: [
		"The prompt is a labelled field with a Send button, and the quick actions are a named group of buttons.",
		"The answer is announced as it's written. Escape stops it while it runs, and discards the proposal after.",
		"Keeping text in the document is consequential, so an agent must name what it keeps.",
	],
	worstCase: "worst-case.ts",
}
