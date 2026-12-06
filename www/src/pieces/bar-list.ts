import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A list named by its `label`. Each row’s label and value are text, and the bar is hidden from screen readers.",
		"With `href` each row is a link, with `onPick` a button. A label cut short on screen stays whole in its `title`.",
	],
	worstCase: "worst-case.ts",
}
