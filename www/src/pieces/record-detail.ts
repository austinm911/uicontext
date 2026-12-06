import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["j", "k"], does: "Open the next or the previous record" },
		{ keys: ["mod+z", "mod+shift+z"], does: "Undo or redo the last edit made here" },
		{ keys: ["enter"], does: "In the comment box, post it" },
		{ keys: ["escape"], does: "Stop editing a field" },
	],
	accessibility: [
		"Each field is a button that opens its editor; Escape closes it without saving.",
		"A read-only field says why when it has focus or is tapped, read as its description, and a refused edit restores the old value.",
	],
	worstCase: "worst-case.ts",
}
