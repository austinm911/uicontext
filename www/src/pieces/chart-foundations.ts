import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Every chart is a named figure with a hidden table of its data, and View as table shows that table instead of the plot.",
		"The legend's entries are toggle buttons (`aria-pressed`). A hidden series keeps its color when it comes back.",
		"Loading is a status, a failure is an alert with Retry, and both keep the plot's height so nothing moves.",
	],
	worstCase: "worst-case.ts",
}
