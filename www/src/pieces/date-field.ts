import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright"], does: "Move between the month, day and year" },
		{ keys: ["arrowup", "arrowdown"], does: "Step the part up or down" },
		{ keys: ["digits"], does: "Type the part" },
		{ keys: ["backspace"], does: "Clear the part" },
		{ keys: ["escape"], does: "Undo what was typed since the last saved value" },
	],
	accessibility: [
		"A `group` named by the label holds one `spinbutton` per part, each named for it and read with its value (“12 – December”, or “Empty”). The parts keep the locale’s order and read left to right on a right-to-left page.",
		"A problem shows under the field in a polite live region tied to each part by `aria-describedby`, and every part is `aria-invalid` while it shows. The clear button stays out of the Tab order.",
	],
	worstCase: "worst-case.ts",
}
