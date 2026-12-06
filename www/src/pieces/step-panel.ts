import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowdown", "arrowup"], does: "In the data search, move the highlight" },
		{ keys: ["enter"], does: "Insert the highlighted data; in a one-line field, save it" },
		{ keys: ["arrowleft", "arrowright"], does: "Step over a data pill" },
		{ keys: ["backspace", "delete"], does: "Remove the pill before or after the caret" },
		{ keys: ["enter", "escape"], does: "Renaming the step, keep the name or cancel" },
	],
	accessibility: [
		"Setup, fields and test are fieldsets with legends; each field's hint, type warning and error are tied to it with `aria-describedby`.",
		"A field's text and pills are one labelled group. Backspace at the start of a text run removes the pill before it, and the arrow keys step over pills.",
		"Insert data opens a searchable list of earlier steps' outputs; the arrows and Enter insert one at the caret.",
		"A text field sends its value when you leave it, so typing never sends a request per key. The test result is announced when it arrives.",
	],
	worstCase: "worst-case.ts",
}
