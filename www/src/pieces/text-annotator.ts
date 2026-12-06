import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright", "arrowup", "arrowdown"], does: "Move a word" },
		{ keys: ["shift+arrowleft", "shift+arrowright"], does: "Extend the selection a word" },
		{ keys: ["home", "end"], does: "Go to the first or the last word" },
		{ keys: ["digits"], does: "Label the selection with the label of that number" },
		{ keys: ["delete", "backspace"], does: "Remove the label here" },
		{ keys: ["escape"], does: "Clear the selection" },
	],
	accessibility: [
		"The text is one focusable `group` named by `label`; what’s selected or picked, and what to press next, is read out from a `status` tied to it.",
		"Each labeled stretch is a `<mark>` followed by its label’s name as text, so labels never rest on color. The label buttons sit in a `toolbar` and carry their number as `aria-keyshortcuts`.",
		"Beside the text, a named section counts the labels and lists each stretch as a button, with `aria-pressed`, that picks it.",
	],
	worstCase: "worst-case.ts",
}
