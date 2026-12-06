import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The template is a text area labelled by `label`; the highlighted copy behind it is hidden, so screen readers read the plain text, braces and all.",
		"A variable the app doesn’t offer is announced (`role=\"status\"`) and read as the field’s description. Each Insert button names its variable and puts it at the cursor, and each sample field names the variable it fills.",
		"The preview is a focusable region named Preview, so the keyboard can scroll it.",
	],
	worstCase: "worst-case.ts",
}
