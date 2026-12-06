import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowdown", "arrowup"], does: "Move between layers and select them" },
		{ keys: ["arrowright"], does: "Open a group, or move into it" },
		{ keys: ["arrowleft"], does: "Close it, or move to the parent" },
		{ keys: ["home", "end"], does: "Go to the first or the last layer" },
		{ keys: ["f2", "enter"], does: "Rename the layer" },
	],
	accessibility: [
		"A `tree` named by `label` that allows several selected; each layer is a `treeitem` with its level, `aria-selected` and, for groups, `aria-expanded`. It’s one Tab stop, and the canvas’s selection scrolls into view.",
		"Hide and lock are toggle buttons (`aria-pressed`) named for the layer and kept out of the Tab order; Shift+H and Shift+L do the same from the keyboard. Renaming happens in a text box named “Layer name”.",
		"Agents can read the open rows (the first 80) and the selection, select layers, and rename them unless it’s read-only.",
	],
	worstCase: "worst-case.ts",
}
