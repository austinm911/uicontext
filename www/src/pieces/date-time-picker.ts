import { piece as datePicker } from "./date-picker.ts"
import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: datePicker.keyboard,
	accessibility: [
		"A `fieldset` whose `legend` is the label, holding a date picker, a time picker and, with `zonePicker`, a time zone picker, each named.",
		"Notes on a time the clocks skip or repeat, and on the time in the reader’s own zone, sit in a polite live region that describes the fieldset; a warning has an icon as well as its color.",
		"Agents work through its parts: they set the date and the time as a person types them, and pick the zone by name.",
	],
	worstCase: "worst-case.ts",
}
