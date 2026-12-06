import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A `list` named “Version history”. Each version is a toggle button (`aria-pressed`) read as its name, “Current version” or “Autosave”, then who and when.",
		"A run of autosaves is one button with its count (`aria-expanded`) that opens them in place. Restore and Name this version follow the picked version in Tab order.",
	],
	worstCase: "worst-case.ts",
}
