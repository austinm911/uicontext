import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"With `onPress` it’s a button, and with `selected` a toggle with `aria-pressed` and a check; with `href` a link; otherwise plain text.",
		"The × of a removable chip is a button named “Remove <label>”, or `removeLabel`. ChipList is a list named by its `label`, so a screen reader counts the chips.",
	],
	worstCase: "worst-case.ts",
}
