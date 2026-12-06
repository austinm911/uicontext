import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A `section` landmark named “Announcement” (or its `label`), so landmark navigation finds it; it isn’t a live region and doesn’t interrupt a screen reader.",
		"The tone’s icon is hidden; the title says what’s wrong. The action is a real link or button, and the dismiss button is labelled.",
	],
	worstCase: "worst-case.ts",
}
