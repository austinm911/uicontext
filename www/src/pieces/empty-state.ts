import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"An empty state's title can be an `h2` or `h3` when it stands for a whole page.",
		"An error banner is an `alert`, or a polite `status` with `urgent: false`; its next step is a real button or link and its dismiss button is labelled.",
		"Agents read the banner's sentence, next step and action, and can take the next step or dismiss it, as a person would.",
	],
	worstCase: "worst-case.ts",
}
