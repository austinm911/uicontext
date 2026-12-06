import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"An `img` named by its label and the value: “Invite link, as a QR code: https://…”, so a screen reader hears what it holds.",
		"`caption` shows the value under it as text, for anyone who can’t scan. Text too long for any code is an `alert` that says so.",
	],
	worstCase: "worst-case.ts",
}
