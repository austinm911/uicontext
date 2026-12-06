import { overlayClose } from "./keys.ts"
import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["tab", "shift+tab"], does: "Move between its controls; focus stays inside", native: true },
		overlayClose,
	],
	accessibility: [
		"A modal dialog named by its title: focus moves in and stays, and goes back to what opened it when it closes.",
		"Escape, a press on the dimmed page, a swipe toward its edge or the Close button ask to close; your Model decides whether it does.",
	],
	worstCase: "worst-case.ts",
}
