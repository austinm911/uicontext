import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The code is a focusable `region` named by its file name, or “Code” or “Command”, so the keyboard can reach it and scroll a long line sideways.",
		"Line numbers are hidden from screen readers, and code reads left to right on any page. Copy is a button named for what it copies, and it takes the whole code, folded lines included.",
		"Show all is a button with `aria-expanded` that says how many lines there are.",
	],
	worstCase: "worst-case.ts",
}
