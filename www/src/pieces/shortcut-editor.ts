import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["enter", "space"], does: "On a shortcut, start recording a new one", native: true },
		{ keys: ["letters"], does: "Recording, press the keys to use" },
		{ keys: ["escape"], does: "Recording, stop without a change" },
		{ keys: ["backspace", "delete"], does: "Recording, remove the shortcut" },
	],
	accessibility: [
		"A table named by `label`, with each command a row header. Each shortcut is a button that reads the command and its keys spelled out, and `aria-pressed` while it records.",
		"Keys the browser keeps, keys that would fire while typing, and keys another command already uses are refused in an alert under the row, and focus comes back to the shortcut after you answer. A clash that stands is shown under the command’s name and describes its button.",
		"A search with no matches says so as a status.",
	],
	worstCase: "worst-case.ts",
}
