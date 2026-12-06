import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowdown", "arrowup"], does: "Move between files" },
		{ keys: ["shift+arrowdown", "shift+arrowup"], does: "Extend the selection" },
		{ keys: ["home", "end"], does: "Go to the first or the last file" },
		{ keys: ["enter"], does: "Open the file, or go into the folder" },
		{ keys: ["alt+arrowup", "backspace"], does: "Go up a folder" },
		{ keys: ["space"], does: "Add the file to the selection, or take it out" },
		{ keys: ["mod+a"], does: "Select every file" },
		{ keys: ["f2"], does: "Rename it; Enter keeps the name and Escape cancels" },
		{ keys: ["delete"], does: "Delete the selected files" },
		{ keys: ["letters"], does: "Jump to the next name that starts with the letter" },
	],
	accessibility: [
		"The files are a `listbox` with `aria-multiselectable`, named for the open folder: one Tab stop, with `aria-activedescendant` following the arrows and `aria-selected` on each file.",
		"The path is a `nav` whose open folder is `aria-current=\"page\"`, the actions are a `toolbar`, and the footer is a `role=\"status\"` that reads the count and what’s selected.",
		"Renaming puts a text field named for the file in its row. With `readOnly`, files open, but New folder, Rename, Move, Delete and dragging are gone.",
	],
	worstCase: "worst-case.ts",
}
