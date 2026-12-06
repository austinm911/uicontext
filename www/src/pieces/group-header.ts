import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A heading, `h3` unless `level` says otherwise, so groups show in a screen reader’s list of headings; the count is read after the title.",
		"With `onToggle` the title and count are one button whose `aria-expanded` says whether the group is open, and `aria-controls` points at its rows. Actions at the end stay separate buttons.",
	],
	worstCase: "worst-case.ts",
}
