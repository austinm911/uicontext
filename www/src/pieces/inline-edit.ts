import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["enter", "space"], does: "On the text, start editing with it selected" },
		{ keys: ["enter"], does: "Save" },
		{ keys: ["escape"], does: "Put the old text back" },
		{ keys: ["tab"], does: "Save and move on" },
	],
	accessibility: [
		"At rest the text is a button whose name starts with the words it shows, so voice control can say them, then what pressing does: “Checkout redesign, edit project name”; an empty one adds “empty”.",
		"Pressed, it becomes a text field named by `label` with the text selected. After Enter or Escape, focus goes back to the button.",
	],
	worstCase: "worst-case.ts",
}
