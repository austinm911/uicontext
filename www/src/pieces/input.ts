import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Each field connects its label, hint and error to the control with `for`, `aria-describedby` and `aria-invalid`.",
		"Errors are announced as they appear. Forms set `novalidate`, so your validation decides what to show.",
	],
	worstCase: "worst-case.ts",
}
