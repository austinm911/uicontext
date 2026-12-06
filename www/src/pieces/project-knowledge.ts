import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["escape"], does: "Stop editing the instructions" },
	],
	accessibility: [
		"Add is a real file input behind a label, so it works from the keyboard and with a screen reader. Dropping files on the card does the same.",
		"Long file names are cut in the middle so the extension stays; the full name is the row's tooltip.",
		"Instructions count their characters as you type and refuse to save past the limit; Escape cancels.",
	],
	worstCase: "worst-case.ts",
}
