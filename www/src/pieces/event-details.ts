import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The details are a `dialog` named by the event’s title, focused as it opens; Escape, a press outside or the named close button closes it. Guests’ replies read as words (“3 yes, 1 maybe”), and a locked event says why in place of Edit and Delete.",
		"The editor is a modal dialog with a label on every field and each error tied to its field. Weekday toggles are `aria-pressed` buttons named for the whole day, colors are a `radiogroup` of named swatches, and a failed save is an alert.",
	],
	worstCase: "worst-case.ts",
}
