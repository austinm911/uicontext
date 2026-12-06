import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["alt+arrowdown", "alt+arrowup"], does: "Open the next or the previous channel" },
		{ keys: ["alt+shift+arrowdown", "alt+shift+arrowup"], does: "Open the next or the previous unread channel; on a row that moves, move it instead" },
	],
	accessibility: [
		"Each section's heading is a button that folds it (`aria-expanded`); Unreads is a toggle button.",
		"Rows are links that say what they are and what they want: “channel design-crit, 1 mention, muted”. Alt+Up and Alt+Down move between conversations from anywhere; Alt+Shift with the arrows moves a focused row.",
	],
	worstCase: "worst-case.ts",
}
