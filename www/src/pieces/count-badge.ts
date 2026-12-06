import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The number is hidden from screen readers, which hear words instead: “3 unread messages”, “More than 99 notifications”. A dot reads its `label`, and nothing is drawn at 0.",
		"Over an icon button, the button’s `aria-label` replaces what’s inside it, so put `countWords` in the label too.",
	],
	worstCase: "worst-case.ts",
}
