import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Each field’s control takes its id from `fieldId`, so its label, its error and the error summary’s link all find it. The error is the control’s description and sets `aria-invalid`; a required field sets `aria-required`.",
		"Errors wait until someone has typed in a field and left it, or submits: tabbing through empty fields says nothing. After a refused submit, `focusField` moves focus to the first field to fix and scrolls it to the middle of the view.",
	],
	worstCase: "worst-case.ts",
}
