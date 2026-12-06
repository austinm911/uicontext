import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A key someone types into a field, an editor or a role=textbox stays a letter, and keys pressed inside a dialog, menu or popover stay theirs.",
		"Shortcuts are single keys, so name each one where people see the action (a Kbd beside it, or in the command menu) for those who can't find them otherwise.",
	],
	worstCase: { none: "Page keys draw nothing; they only listen for keys, so there’s no data to strain." },
}
