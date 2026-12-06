import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["tab"], does: "Reach the toolbar once, on the button used last" },
		{ keys: ["arrowright", "arrowleft"], does: "Move to the next or previous button" },
		{ keys: ["home", "end"], does: "Move to the first or last button" },
		{ keys: ["enter", "space"], does: "Press the button" },
	],
	accessibility: [
		"A `toolbar` named by its `label`, with one Tab stop: focus returns to the button used last, and the arrow keys swap in right-to-left text. Separators are `separator`s.",
		"A toggle carries `aria-pressed`; an icon-only button is named by its label and shows it, with its shortcut, as a tooltip, and a shortcut is announced through `aria-keyshortcuts`. A `text` item such as “3 selected” is read as plain text.",
	],
	worstCase: "worst-case.ts",
}
