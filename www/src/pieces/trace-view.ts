import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowdown", "arrowup"], does: "Move between steps" },
		{ keys: ["arrowright"], does: "Open a step, or move into it" },
		{ keys: ["arrowleft"], does: "Close it, or move to its parent" },
		{ keys: ["home", "end"], does: "Go to the first or the last step" },
		{ keys: ["enter", "space"], does: "Show the step’s details" },
		{ keys: ["*"], does: "Open every step beside this one" },
		{ keys: ["letters"], does: "Jump to the next step that starts with what’s typed" },
	],
	accessibility: [
		"The steps are a `tree` named by `label`, with one tab stop: each `treeitem` says its level, its place among its siblings, and whether it’s open or chosen.",
		"Each step is read with its kind, how long it took, when it started and whether it failed; the bars and the time axis are hidden from screen readers.",
		"A chosen step’s details are a section named for it, and a failure is announced as an alert. Long input and output can take focus to scroll.",
	],
	worstCase: "worst-case.ts",
}
