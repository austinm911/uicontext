import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowup", "arrowdown"], does: "Step the value up or down" },
		{ keys: ["shift+arrowup", "shift+arrowdown"], does: "Step by ten" },
		{ keys: ["alt+arrowup", "alt+arrowdown"], does: "Step by a tenth" },
	],
	accessibility: [
		"The field is labelled by `label`; the − and + buttons are named for it (“Decrease Seats”) and turn off at `min` and `max`.",
		"A description or error under it describes the field; an error is an alert and marks the field `aria-invalid`. A `suffix` is for the eye only, so put the unit in the label or `format` too.",
	],
	worstCase: "worst-case.ts",
}
