import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["letters"], does: "Filter the options" },
		{ keys: ["arrowdown", "arrowup"], does: "Open the list, then move through it" },
		{ keys: ["enter"], does: "Pick the highlighted option, or unpick it" },
		{ keys: ["backspace"], does: "In an empty field, remove the last pick" },
		{ keys: ["arrowleft", "arrowright"], does: "Move between picks and back to the field" },
		{ keys: ["escape"], does: "Close the list" },
	],
	accessibility: [
		"The field is a `combobox` named by `label`, over a `listbox` that says it takes several picks; each option says whether it’s picked with `aria-selected`, and a check shows it too.",
		"Each pick is a chip with a “Remove” button named for it, and a status line says which one was removed. “Nothing matches” is read as a status.",
		"A pick past `max` is refused with a reason read as an alert, and the count under the field says how many are picked.",
	],
	worstCase: "worst-case.ts",
}
