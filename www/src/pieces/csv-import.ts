import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Each field’s column is a `select` labeled by the field, with `aria-required` on required ones and the first row’s value, or what’s wrong with it, as its description.",
		"The preview is a `table` with column headers in a scrolling region you can Tab to; a bad cell gives its problem in a tooltip as well as in color.",
		"The line by Import is a `role=\"status\"` that says how many rows will import, how many are skipped and why; a file that can’t be read says so in a `role=\"alert\"`.",
	],
	worstCase: "worst-case.ts",
}
